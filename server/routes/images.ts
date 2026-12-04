import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import express, { Router } from 'express'
import { HttpError } from '../httpError.ts'
import { IMAGE_URL_PREFIX, UPLOADS_DIR } from '../uploads.ts'

// Mounted at /api/images.
export const imagesRouter = Router()

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
}
export const MAX_IMAGE_SIZE = '10mb'

// POST /api/images with the photo itself as the body (Content-Type: image/jpeg, image/png, image/webp
// or image/gif) → 201 { url: "/api/images/<new file>" }
imagesRouter.post('/', express.raw({ type: Object.keys(EXTENSIONS), limit: MAX_IMAGE_SIZE }), async (req, res) => {
  const type = (req.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase()
  const extension = EXTENSIONS[type]
  if (!extension || !Buffer.isBuffer(req.body) || req.body.length === 0) {
    throw new HttpError(400, 'Upload a JPEG, PNG, WebP or GIF image')
  }
  const file = `${randomUUID()}.${extension}`
  await mkdir(UPLOADS_DIR, { recursive: true })
  await writeFile(path.join(UPLOADS_DIR, file), req.body)
  res.status(201).json({ url: `${IMAGE_URL_PREFIX}${file}` })
})

// GET /api/images/<file> → the photo
imagesRouter.use(express.static(UPLOADS_DIR, { index: false }))
