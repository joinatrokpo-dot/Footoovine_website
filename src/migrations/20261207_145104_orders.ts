import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_orders_status" AS ENUM('Payée', 'Remise au livreur', 'Livrée', 'Annulée');
  CREATE TYPE "public"."enum_orders_payment_status" AS ENUM('retenu', 'reversé', 'remboursé');
  CREATE TYPE "public"."enum_orders_buyer_return_choice" AS ENUM('ok', 'issue', 'not_received');
  CREATE TYPE "public"."enum_orders_payout_status" AS ENUM('En attente du retour', 'Reversement déclenché', 'Suspendu (réclamation)', 'Suspendu (non-réception)');
  CREATE TABLE "orders" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"number" varchar,
  	"checkout_id" varchar NOT NULL,
  	"buyer_id" integer NOT NULL,
  	"seller_id" integer NOT NULL,
  	"price_fcfa" numeric NOT NULL,
  	"delivery_fee_fcfa" numeric NOT NULL,
  	"commission_rate" numeric NOT NULL,
  	"commission_fcfa" numeric NOT NULL,
  	"seller_share_fcfa" numeric NOT NULL,
  	"delivery_full_name" varchar NOT NULL,
  	"delivery_phone" varchar NOT NULL,
  	"delivery_address" varchar NOT NULL,
  	"delivery_notes" varchar,
  	"status" "enum_orders_status" DEFAULT 'Payée' NOT NULL,
  	"payment_status" "enum_orders_payment_status" DEFAULT 'retenu' NOT NULL,
  	"payment_reference" varchar,
  	"delivery_sent_at" timestamp(3) with time zone,
  	"first_notice_at" timestamp(3) with time zone,
  	"last_reminder_at" timestamp(3) with time zone,
  	"buyer_return_choice" "enum_orders_buyer_return_choice",
  	"payout_status" "enum_orders_payout_status" DEFAULT 'En attente du retour' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "orders_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"articles_id" integer
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "orders_id" integer;
  ALTER TABLE "orders" ADD CONSTRAINT "orders_buyer_id_users_id_fk" FOREIGN KEY ("buyer_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "orders" ADD CONSTRAINT "orders_seller_id_users_id_fk" FOREIGN KEY ("seller_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "orders_rels" ADD CONSTRAINT "orders_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "orders_rels" ADD CONSTRAINT "orders_rels_articles_fk" FOREIGN KEY ("articles_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "orders_number_idx" ON "orders" USING btree ("number");
  CREATE INDEX "orders_checkout_id_idx" ON "orders" USING btree ("checkout_id");
  CREATE INDEX "orders_buyer_idx" ON "orders" USING btree ("buyer_id");
  CREATE INDEX "orders_seller_idx" ON "orders" USING btree ("seller_id");
  CREATE INDEX "orders_updated_at_idx" ON "orders" USING btree ("updated_at");
  CREATE INDEX "orders_created_at_idx" ON "orders" USING btree ("created_at");
  CREATE INDEX "orders_rels_order_idx" ON "orders_rels" USING btree ("order");
  CREATE INDEX "orders_rels_parent_idx" ON "orders_rels" USING btree ("parent_id");
  CREATE INDEX "orders_rels_path_idx" ON "orders_rels" USING btree ("path");
  CREATE INDEX "orders_rels_articles_id_idx" ON "orders_rels" USING btree ("articles_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_orders_fk" FOREIGN KEY ("orders_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_orders_id_idx" ON "payload_locked_documents_rels" USING btree ("orders_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "orders_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "orders" CASCADE;
  DROP TABLE "orders_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_orders_fk";
  
  DROP INDEX "payload_locked_documents_rels_orders_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "orders_id";
  DROP TYPE "public"."enum_orders_status";
  DROP TYPE "public"."enum_orders_payment_status";
  DROP TYPE "public"."enum_orders_buyer_return_choice";
  DROP TYPE "public"."enum_orders_payout_status";`)
}
