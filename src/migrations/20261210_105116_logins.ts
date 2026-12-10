import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "logins" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "logins_id" integer;
  ALTER TABLE "logins" ADD CONSTRAINT "logins_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "logins_user_idx" ON "logins" USING btree ("user_id");
  CREATE INDEX "logins_updated_at_idx" ON "logins" USING btree ("updated_at");
  CREATE INDEX "logins_created_at_idx" ON "logins" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_logins_fk" FOREIGN KEY ("logins_id") REFERENCES "public"."logins"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_logins_id_idx" ON "payload_locked_documents_rels" USING btree ("logins_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "logins" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "logins" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_logins_fk";
  
  DROP INDEX "payload_locked_documents_rels_logins_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "logins_id";`)
}
