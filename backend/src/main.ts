import { ValidationPipe } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import * as express from 'express'
import { resolve } from 'path'
import { AppModule } from './app.module'

async function bootstrap() {
  const port = Number(process.env.PORT || 3000)
  const projectRoot = resolve(process.cwd(), '..')
  const adminRoot = resolve(projectRoot, 'admin')
  const uploadRoot = resolve(process.cwd(), 'uploads')

  console.log('[bootstrap] starting app', {
    cwd: process.cwd(),
    projectRoot,
    adminRoot,
    uploadRoot,
    port,
    nodeEnv: process.env.NODE_ENV,
  })

  const app = await NestFactory.create(AppModule, {
    rawBody: true,
  })

  app.enableCors({
    origin: true,
    credentials: false,
  })

  app.use('/admin', express.static(adminRoot))
  app.use('/uploads', express.static(uploadRoot))

  app.setGlobalPrefix('api')
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  )

  console.log('[bootstrap] app initialized, about to listen', { port })
  await app.listen(port, '0.0.0.0')
  console.log('[bootstrap] listening success', {
    port,
    url: await app.getUrl(),
  })
}

process.on('unhandledRejection', (error) => {
  console.error('[bootstrap] unhandledRejection', error)
})

process.on('uncaughtException', (error) => {
  console.error('[bootstrap] uncaughtException', error)
})

bootstrap().catch((error) => {
  console.error('[bootstrap] startup failed', error)
  process.exit(1)
})
