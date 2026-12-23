import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/prisma/client.js'
import { env } from './env.js'
import { HttpError } from '../types/http-error.js'

let prismaClient: PrismaClient | undefined

export function getPrismaClient(): PrismaClient {
  if (!env.DATABASE_URL) {
    throw new HttpError(503, 'DATABASE_NOT_CONFIGURED', 'Database operations are unavailable until DATABASE_URL is configured.')
  }

  if (!prismaClient) {
    const adapter = new PrismaPg({
      connectionString: env.DATABASE_URL,
      max: 10,
      connectionTimeoutMillis: 15_000,
      idleTimeoutMillis: 30_000,
      keepAlive: true,
    })
    prismaClient = new PrismaClient({
      adapter,
      transactionOptions: {
        maxWait: 15_000,
        timeout: 30_000,
      },
    })
  }

  return prismaClient
}
