import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "admin_actions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"actor_id" integer,
  	"actor_name" varchar NOT NULL,
  	"action" varchar NOT NULL,
  	"link" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "admin_actions_id" integer;
  ALTER TABLE "admin_actions" ADD CONSTRAINT "admin_actions_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "admin_actions_actor_idx" ON "admin_actions" USING btree ("actor_id");
  CREATE INDEX "admin_actions_updated_at_idx" ON "admin_actions" USING btree ("updated_at");
  CREATE INDEX "admin_actions_created_at_idx" ON "admin_actions" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_admin_actions_fk" FOREIGN KEY ("admin_actions_id") REFERENCES "public"."admin_actions"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_admin_actions_id_idx" ON "payload_locked_documents_rels" USING btree ("admin_actions_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "admin_actions" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "admin_actions" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_admin_actions_fk";
  
  DROP INDEX "payload_locked_documents_rels_admin_actions_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "admin_actions_id";`)
}
