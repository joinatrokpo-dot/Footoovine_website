import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

import { slugify } from '@/collections/Categories'

// Owner decision 2026-12-21: « Vêtements » is split into precise categories. The old category becomes
// « Autres vêtements » (same id, so its articles stay attached); the team reclassifies them by hand.
const CLOTHING = ['Robes', 'Pantalons', 'Jupes', 'Chemises', 'Hauts', 'Ensembles', 'Vestes & manteaux']
const TRACKING_TABLE = '_migration_20261221_clothing_categories'

function assertNoErrors(errors: unknown[], context: string) {
  if (errors.length > 0) {
    throw new Error(`${context} : ${errors.length} erreur(s) lors de la mise à jour des articles`)
  }
}

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS ${sql.identifier(TRACKING_TABLE)} (
      "category_id" integer PRIMARY KEY,
      "action" varchar NOT NULL,
      "prev_name" varchar,
      "prev_has_size" boolean,
      "prev_order" numeric,
      "moved_article_ids" text
    )
  `)
  await db.execute(sql`
    ALTER TABLE ${sql.identifier(TRACKING_TABLE)}
    ADD COLUMN IF NOT EXISTS "moved_article_ids" text
  `)

  // Look up by slug so manual categories with another case or punctuation (« robes », « Vestes manteaux ») are reused.
  const findBySlug = async (name: string) =>
    (
      await payload.find({
        collection: 'categories',
        where: { slug: { equals: slugify(name) } },
        limit: 1,
        req,
      })
    ).docs[0]

  const old = await findBySlug('Vêtements')
  const existingOther = await findBySlug('Autres vêtements')
  if (old) {
    if (existingOther) {
      // « Autres vêtements » already exists: move articles to it, remember their ids, then delete « Vêtements ».
      const { docs: toMove } = await payload.find({
        collection: 'articles',
        where: { category: { equals: old.id } },
        depth: 0,
        pagination: false,
        overrideAccess: true,
        req,
      })
      const movedIds = toMove.map((a) => a.id)
      if (movedIds.length > 0) {
        const res = await payload.update({
          collection: 'articles',
          where: { id: { in: movedIds } },
          data: { category: existingOther.id },
          overrideAccess: true,
          req,
        })
        assertNoErrors(res.errors, 'Déplacement vers « Autres vêtements »')
      }
      await db.execute(sql`
        INSERT INTO ${sql.identifier(TRACKING_TABLE)} ("category_id", "action", "prev_name", "prev_has_size", "prev_order", "moved_article_ids")
        VALUES (${old.id}, 'deleted', ${old.name}, ${Boolean(old.hasSize)}, ${old.order ?? 10}, ${JSON.stringify(movedIds)})
        ON CONFLICT ("category_id") DO NOTHING
      `)
      await payload.delete({ collection: 'categories', id: old.id, req })
    } else {
      await db.execute(sql`
        INSERT INTO ${sql.identifier(TRACKING_TABLE)} ("category_id", "action", "prev_name", "prev_has_size", "prev_order")
        VALUES (${old.id}, 'renamed', ${old.name}, ${Boolean(old.hasSize)}, ${old.order ?? 10})
        ON CONFLICT ("category_id") DO NOTHING
      `)
      await payload.update({
        collection: 'categories',
        id: old.id,
        data: { name: 'Autres vêtements', hasSize: true, order: 9 },
        req,
      })
    }
  }

  for (const [i, name] of CLOTHING.entries()) {
    // A category the team already created by hand keeps its id, name and articles; only its place changes.
    const existing = await findBySlug(name)
    if (existing) {
      await payload.update({
        collection: 'categories',
        id: existing.id,
        data: { hasSize: true, order: i + 1 },
        req,
      })
    } else {
      const created = await payload.create({
        collection: 'categories',
        data: { name, hasSize: true, order: i + 1 },
        req,
      })
      await db.execute(sql`
        INSERT INTO ${sql.identifier(TRACKING_TABLE)} ("category_id", "action")
        VALUES (${created.id}, 'created')
        ON CONFLICT ("category_id") DO NOTHING
      `)
    }
  }
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  const exists = await db.execute(sql`SELECT to_regclass(${`public.${TRACKING_TABLE}`}) AS "tbl"`)
  const rows = exists.rows as { tbl: string | null }[]
  if (!rows[0]?.tbl) return

  const tracked = await db.execute(sql`
    SELECT "category_id", "action", "prev_name", "prev_has_size", "prev_order", "moved_article_ids"
    FROM ${sql.identifier(TRACKING_TABLE)}
  `)

  for (const row of tracked.rows as {
    category_id: number
    action: string
    prev_name: string | null
    prev_has_size: boolean | null
    prev_order: string | number | null
    moved_article_ids: string | null
  }[]) {
    if (row.action === 'deleted' && row.prev_name) {
      const existingBySlug = (
        await payload.find({
          collection: 'categories',
          where: { slug: { equals: slugify(row.prev_name) } },
          limit: 1,
          req,
        })
      ).docs[0]
      const restored =
        existingBySlug ??
        (await payload.create({
          collection: 'categories',
          data: {
            name: row.prev_name,
            hasSize: Boolean(row.prev_has_size),
            order: row.prev_order === null ? 10 : Number(row.prev_order),
          },
          req,
        }))
      const movedIds: number[] = row.moved_article_ids ? JSON.parse(row.moved_article_ids) : []
      if (movedIds.length > 0) {
        const res = await payload.update({
          collection: 'articles',
          where: { id: { in: movedIds } },
          data: { category: restored.id },
          overrideAccess: true,
          req,
        })
        assertNoErrors(res.errors, 'Restauration des articles vers « Vêtements »')
      }
      continue
    }

    const existing = (
      await payload.find({
        collection: 'categories',
        where: { id: { equals: row.category_id } },
        limit: 1,
        req,
      })
    ).docs[0]
    if (!existing) continue

    if (row.action === 'renamed' && row.prev_name) {
      await payload.update({
        collection: 'categories',
        id: row.category_id,
        data: {
          name: row.prev_name,
          hasSize: Boolean(row.prev_has_size),
          order: row.prev_order === null ? 10 : Number(row.prev_order),
        },
        req,
      })
      continue
    }
    if (row.action === 'created') {
      // Categories already used by articles are kept rather than leave articles without one.
      const used = await payload.count({
        collection: 'articles',
        where: { category: { equals: row.category_id } },
        req,
      })
      if (used.totalDocs === 0) {
        await payload.delete({ collection: 'categories', id: row.category_id, req })
      }
    }
  }

  await db.execute(sql`DROP TABLE IF EXISTS ${sql.identifier(TRACKING_TABLE)}`)
}
