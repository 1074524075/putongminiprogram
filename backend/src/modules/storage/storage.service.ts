import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { mkdir, writeFile } from 'fs/promises'
import { extname, resolve } from 'path'
import { randomUUID } from 'crypto'

type UploadParams = {
  originalName?: string
  mimeType?: string
  folder?: string
  buffer: Buffer
}

@Injectable()
export class StorageService {
  constructor(private readonly configService: ConfigService) {}

  private sanitizeFolder(folder?: string) {
    const raw = (folder || 'products').trim().toLowerCase()
    return raw.replace(/[^a-z0-9/_-]/g, '').replace(/^\/+|\/+$/g, '') || 'products'
  }

  private guessExt(originalName?: string, mimeType?: string) {
    const ext = extname(originalName || '').toLowerCase()
    if (ext) {
      return ext
    }
    if (mimeType === 'image/png') {
      return '.png'
    }
    if (mimeType === 'image/webp') {
      return '.webp'
    }
    if (mimeType === 'image/gif') {
      return '.gif'
    }
    return '.jpg'
  }

  async uploadImage(params: UploadParams) {
    const provider = (this.configService.get<string>('STORAGE_PROVIDER') || 'local').trim().toLowerCase()
    if (provider !== 'local') {
      throw new Error(`当前仅实现本地存储，未接入 provider=${provider}`)
    }

    const folder = this.sanitizeFolder(params.folder)
    const ext = this.guessExt(params.originalName, params.mimeType)
    const now = new Date()
    const year = `${now.getFullYear()}`
    const month = `${now.getMonth() + 1}`.padStart(2, '0')
    const day = `${now.getDate()}`.padStart(2, '0')
    const objectKey = `${folder}/${year}/${month}/${day}/${randomUUID()}${ext}`
    const relativePath = resolve('uploads', objectKey)
    const targetPath = resolve(process.cwd(), relativePath)

    await mkdir(resolve(targetPath, '..'), { recursive: true })
    await writeFile(targetPath, params.buffer)

    return {
      provider,
      key: objectKey,
      url: `/uploads/${objectKey}`,
    }
  }
}
