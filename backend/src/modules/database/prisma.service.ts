import { INestApplication, Injectable, OnModuleInit } from '@nestjs/common'
import { PrismaClient } from '@prisma/client'

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  async onModuleInit() {
    const databaseUrl = process.env.DATABASE_URL

    if (!databaseUrl) {
      console.error('[prisma] DATABASE_URL is missing')
      throw new Error('DATABASE_URL is missing')
    }

    try {
      const parsed = new URL(databaseUrl)
      console.log('[prisma] connecting', {
        host: parsed.hostname,
        port: parsed.port || '5432',
        database: parsed.pathname.replace(/^\//, ''),
        username: decodeURIComponent(parsed.username),
      })
    } catch (error) {
      console.error('[prisma] DATABASE_URL parse failed', {
        message: error instanceof Error ? error.message : String(error),
      })
    }

    try {
      await this.$connect()
      console.log('[prisma] connected')
    } catch (error) {
      console.error('[prisma] connect failed', {
        message: error instanceof Error ? error.message : String(error),
      })
      throw error
    }
  }

  async enableShutdownHooks(app: INestApplication) {
    ;(this as PrismaClient).$on('beforeExit' as never, async () => {
      await app.close()
    })
  }
}
