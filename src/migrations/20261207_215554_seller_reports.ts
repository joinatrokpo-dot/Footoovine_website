import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_seller_reports_status" AS ENUM('ouvert', 'traité');
  ALTER TYPE "public"."enum_notifications_kind" ADD VALUE 'signalement';
  CREATE TABLE "seller_reports" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"article_id" integer NOT NULL,
  	"seller_id" integer NOT NULL,
  	"reporter_id" integer NOT NULL,
  	"reason" varchar NOT NULL,
  	"details" varchar,
  	"status" "enum_seller_reports_status" DEFAULT 'ouvert' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "seller_reports_id" integer;
  ALTER TABLE "seller_reports" ADD CONSTRAINT "seller_reports_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "seller_reports" ADD CONSTRAINT "seller_reports_seller_id_users_id_fk" FOREIGN KEY ("seller_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "seller_reports" ADD CONSTRAINT "seller_reports_reporter_id_users_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "seller_reports_article_idx" ON "seller_reports" USING btree ("article_id");
  CREATE INDEX "seller_reports_seller_idx" ON "seller_reports" USING btree ("seller_id");
  CREATE INDEX "seller_reports_reporter_idx" ON "seller_reports" USING btree ("reporter_id");
  CREATE INDEX "seller_reports_status_idx" ON "seller_reports" USING btree ("status");
  CREATE INDEX "seller_reports_updated_at_idx" ON "seller_reports" USING btree ("updated_at");
  CREATE INDEX "seller_reports_created_at_idx" ON "seller_reports" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_seller_reports_fk" FOREIGN KEY ("seller_reports_id") REFERENCES "public"."seller_reports"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_seller_reports_id_idx" ON "payload_locked_documents_rels" USING btree ("seller_reports_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "seller_reports" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "seller_reports" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_seller_reports_fk";
  
  ALTER TABLE "notifications" ALTER COLUMN "kind" SET DATA TYPE text;
  DROP TYPE "public"."enum_notifications_kind";
  CREATE TYPE "public"."enum_notifications_kind" AS ENUM('article', 'commande', 'retour_colis', 'rappel_retour', 'reclamation', 'alerte', 'reversement');
  ALTER TABLE "notifications" ALTER COLUMN "kind" SET DATA TYPE "public"."enum_notifications_kind" USING "kind"::"public"."enum_notifications_kind";
  DROP INDEX "payload_locked_documents_rels_seller_reports_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "seller_reports_id";
  DROP TYPE "public"."enum_seller_reports_status";`)
}
