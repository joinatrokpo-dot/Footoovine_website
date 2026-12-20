import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payouts" ADD COLUMN "paid_at" timestamp(3) with time zone;
  ALTER TABLE "payouts" ADD COLUMN "paid_by_id" integer;
  ALTER TABLE "payouts" ADD CONSTRAINT "payouts_paid_by_id_users_id_fk" FOREIGN KEY ("paid_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "payouts_paid_at_idx" ON "payouts" USING btree ("paid_at");
  CREATE INDEX "payouts_paid_by_idx" ON "payouts" USING btree ("paid_by_id");
  -- Payouts made so far came from simulated payments: settled, so the team never sends real money for them.
  UPDATE "payouts" SET "paid_at" = "created_at";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payouts" DROP CONSTRAINT "payouts_paid_by_id_users_id_fk";
  
  DROP INDEX "payouts_paid_at_idx";
  DROP INDEX "payouts_paid_by_idx";
  ALTER TABLE "payouts" DROP COLUMN "paid_at";
  ALTER TABLE "payouts" DROP COLUMN "paid_by_id";`)
}
