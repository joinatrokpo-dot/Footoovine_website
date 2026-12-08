import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "media" ADD COLUMN "public" boolean DEFAULT false;
  CREATE INDEX "media_public_idx" ON "media" USING btree ("public");
  -- Photos of articles already published stay visible; every other photo becomes private.
  UPDATE "media" SET "public" = true WHERE "id" IN (
    SELECT r."media_id" FROM "articles_rels" r JOIN "articles" a ON a."id" = r."parent_id"
    WHERE r."path" = 'photos' AND a."status" = 'Publié');`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "media_public_idx";
  ALTER TABLE "media" DROP COLUMN "public";`)
}
