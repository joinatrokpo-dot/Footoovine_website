import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_users_identity_status" AS ENUM('à fournir', 'à vérifier', 'vérifiée', 'refusée');
  ALTER TYPE "public"."enum_media_usage" ADD VALUE 'identite';
  ALTER TYPE "public"."enum_notifications_kind" ADD VALUE 'identite';
  ALTER TABLE "users" ADD COLUMN "identity_status" "enum_users_identity_status" DEFAULT 'à fournir';
  ALTER TABLE "users" ADD COLUMN "identity_document_id" integer;
  ALTER TABLE "articles" ADD COLUMN "listing_photo_id" integer;
  ALTER TABLE "users" ADD CONSTRAINT "users_identity_document_id_media_id_fk" FOREIGN KEY ("identity_document_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "articles" ADD CONSTRAINT "articles_listing_photo_id_media_id_fk" FOREIGN KEY ("listing_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "users_identity_status_idx" ON "users" USING btree ("identity_status");
  CREATE INDEX "users_identity_document_idx" ON "users" USING btree ("identity_document_id");
  CREATE INDEX "articles_listing_photo_idx" ON "articles" USING btree ("listing_photo_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "users" DROP CONSTRAINT "users_identity_document_id_media_id_fk";
  
  ALTER TABLE "articles" DROP CONSTRAINT "articles_listing_photo_id_media_id_fk";
  
  ALTER TABLE "media" ALTER COLUMN "usage" SET DATA TYPE text;
  ALTER TABLE "media" ALTER COLUMN "usage" SET DEFAULT 'article'::text;
  DROP TYPE "public"."enum_media_usage";
  CREATE TYPE "public"."enum_media_usage" AS ENUM('article', 'reclamation');
  ALTER TABLE "media" ALTER COLUMN "usage" SET DEFAULT 'article'::"public"."enum_media_usage";
  ALTER TABLE "media" ALTER COLUMN "usage" SET DATA TYPE "public"."enum_media_usage" USING "usage"::"public"."enum_media_usage";
  ALTER TABLE "notifications" ALTER COLUMN "kind" SET DATA TYPE text;
  DROP TYPE "public"."enum_notifications_kind";
  CREATE TYPE "public"."enum_notifications_kind" AS ENUM('article', 'commande', 'retour_colis', 'rappel_retour', 'reclamation', 'alerte', 'reversement', 'signalement');
  ALTER TABLE "notifications" ALTER COLUMN "kind" SET DATA TYPE "public"."enum_notifications_kind" USING "kind"::"public"."enum_notifications_kind";
  DROP INDEX "users_identity_status_idx";
  DROP INDEX "users_identity_document_idx";
  DROP INDEX "articles_listing_photo_idx";
  ALTER TABLE "users" DROP COLUMN "identity_status";
  ALTER TABLE "users" DROP COLUMN "identity_document_id";
  ALTER TABLE "articles" DROP COLUMN "listing_photo_id";
  DROP TYPE "public"."enum_users_identity_status";`)
}
