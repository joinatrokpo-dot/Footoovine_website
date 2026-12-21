import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_notifications_kind" ADD VALUE 'relance_envoi' BEFORE 'reclamation';
  ALTER TABLE "orders" ADD COLUMN "seller_reminded_at" timestamp(3) with time zone;
  ALTER TABLE "orders" ADD COLUMN "team_alerted_at" timestamp(3) with time zone;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DELETE FROM "notifications" WHERE "kind" = 'relance_envoi';
  ALTER TABLE "notifications" ALTER COLUMN "kind" SET DATA TYPE text;
  DROP TYPE "public"."enum_notifications_kind";
  CREATE TYPE "public"."enum_notifications_kind" AS ENUM('article', 'commande', 'retour_colis', 'rappel_retour', 'reclamation', 'alerte', 'reversement', 'signalement', 'identite');
  ALTER TABLE "notifications" ALTER COLUMN "kind" SET DATA TYPE "public"."enum_notifications_kind" USING "kind"::"public"."enum_notifications_kind";
  ALTER TABLE "orders" DROP COLUMN "seller_reminded_at";
  ALTER TABLE "orders" DROP COLUMN "team_alerted_at";`)
}
