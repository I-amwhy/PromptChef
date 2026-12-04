// Uploaded recipe photos live as files in server/uploads/ (set UPLOADS_DIR to use another folder;
// the tests point it at a temporary one). They're served at /api/images/<file>.
import { unlink } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const UPLOADS_DIR =
  process.env.UPLOADS_DIR ?? path.join(path.dirname(fileURLToPath(import.meta.url)), 'uploads')

export const IMAGE_URL_PREFIX = '/api/images/'

// Deletes the file behind an /api/images/ URL. Missing files and other URLs are ignored.
export async function deleteImage(url: string) {
  if (!url.startsWith(IMAGE_URL_PREFIX)) return
  const file = path.basename(url.slice(IMAGE_URL_PREFIX.length))
  await unlink(path.join(UPLOADS_DIR, file)).catch(() => {})
}
