import { prisma } from './db'

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0]

/**
 * Runs `fn` in a Serializable transaction. A write conflict (P2034) or a transaction that cannot start in
 * time (P2028) is retried once; if it still fails the caller gets a 409 with `conflictMessage`.
 */
export async function serializable<T>(fn: (tx: Tx) => Promise<T>, conflictMessage = 'Conflict, please retry'): Promise<T> {
  const run = () => prisma.$transaction(fn, { isolationLevel: 'Serializable', maxWait: 10000, timeout: 20000 })
  const isConflict = (e: unknown) => ['P2034', 'P2028'].includes((e as { code?: string })?.code ?? '')
  try {
    return await run()
  } catch (e) {
    if (!isConflict(e)) throw e
  }
  try {
    return await run()
  } catch (e) {
    if (isConflict(e)) throw createError({ statusCode: 409, statusMessage: conflictMessage })
    throw e
  }
}
