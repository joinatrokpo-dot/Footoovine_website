import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "users" ADD COLUMN "address" varchar;
  ALTER TABLE "users" ADD COLUMN "seller_agreement_version" varchar;
  ALTER TABLE "users" ADD COLUMN "seller_agreement_signed_at" timestamp(3) with time zone;
  ALTER TABLE "users" ADD COLUMN "seller_agreement_signed_name" varchar;
  ALTER TABLE "users" ADD COLUMN "seller_agreement_signed_ip" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "users" DROP COLUMN "address";
  ALTER TABLE "users" DROP COLUMN "seller_agreement_version";
  ALTER TABLE "users" DROP COLUMN "seller_agreement_signed_at";
  ALTER TABLE "users" DROP COLUMN "seller_agreement_signed_name";
  ALTER TABLE "users" DROP COLUMN "seller_agreement_signed_ip";`)
}
