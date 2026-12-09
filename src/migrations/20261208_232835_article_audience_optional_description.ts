import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_articles_audience" AS ENUM('Femme', 'Homme', 'Enfant', 'Mixte');
  ALTER TABLE "articles" ALTER COLUMN "description" DROP NOT NULL;
  ALTER TABLE "articles" ADD COLUMN "audience" "enum_articles_audience";
  CREATE INDEX "articles_audience_idx" ON "articles" USING btree ("audience");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "articles_audience_idx";
  UPDATE "articles" SET "description" = '' WHERE "description" IS NULL;
  ALTER TABLE "articles" ALTER COLUMN "description" SET NOT NULL;
  ALTER TABLE "articles" DROP COLUMN "audience";
  DROP TYPE "public"."enum_articles_audience";`)
}
