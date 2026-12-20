import type { PostgresAdapter } from '@payloadcms/db-postgres'
import { createLocalReq, type Payload, type PayloadRequest } from 'payload'

type Drizzle = PostgresAdapter['sessions'][string]['db']
export type Transaction = { req: PayloadRequest; db: Drizzle }

// Runs `fn` in one Postgres transaction: `req` for Payload calls, `db` for raw conditional SQL.
export async function withTransaction<T>(
  payload: Payload,
  fn: (req: PayloadRequest, db: Drizzle) => Promise<T>,
): Promise<T> {
  const transactionID = await payload.db.beginTransaction()
  if (!transactionID) throw new Error('Transactions indisponibles')
  const req = await createLocalReq({}, payload)
  req.transactionID = transactionID
  const db = (payload.db as unknown as PostgresAdapter).sessions[transactionID].db
  try {
    const result = await fn(req, db)
    await payload.db.commitTransaction(transactionID)
    return result
  } catch (error) {
    await payload.db.rollbackTransaction(transactionID)
    throw error
  }
}
