import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Owner decision 2026-12-21: commission goes from 30 % to 20 %. Orders already placed keep the rate they froze.
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "settings" ALTER COLUMN "commission_rate" SET DEFAULT 20;
  UPDATE "settings" SET "commission_rate" = 20;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "settings" ALTER COLUMN "commission_rate" SET DEFAULT 30;
  UPDATE "settings" SET "commission_rate" = 30;`)
}
