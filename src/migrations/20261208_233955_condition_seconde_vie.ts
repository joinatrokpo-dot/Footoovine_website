import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Renames the enum value in place so existing articles keep their condition.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_articles_condition" RENAME VALUE 'Seconde main' TO 'Seconde vie';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_articles_condition" RENAME VALUE 'Seconde vie' TO 'Seconde main';`)
}
