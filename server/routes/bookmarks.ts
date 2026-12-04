import { Router } from 'express'
import { loadDb, updateDb } from '../db.ts'
import { HttpError } from '../httpError.ts'

// Mounted at /api/bookmarks. Every route answers with all the bookmarks: { bookmarks: ["beef_tacos", ...] }.
// A bookmark is a recipe id, which is the recipe's folder name, so ids are matched exactly.
export const bookmarksRouter = Router()

function recipeId(value: unknown): string {
  const id = typeof value === 'string' ? value.trim() : ''
  if (!id || id.length > 100) throw new HttpError(400, 'Recipe id must be 1–100 characters')
  return id
}

// GET /api/bookmarks
bookmarksRouter.get('/', async (_req, res) => {
  const db = await loadDb()
  res.json({ bookmarks: db.bookmarks })
})

// POST /api/bookmarks { "id": "beef_tacos" } → bookmarks it (once)
bookmarksRouter.post('/', async (req, res) => {
  const id = recipeId(req.body?.id)
  const db = await updateDb((data) => {
    if (!data.bookmarks.includes(id)) data.bookmarks.push(id)
  })
  res.json({ bookmarks: db.bookmarks })
})

// DELETE /api/bookmarks/beef_tacos → removes the bookmark
bookmarksRouter.delete('/:id', async (req, res) => {
  const id = recipeId(req.params.id)
  const db = await updateDb((data) => {
    data.bookmarks = data.bookmarks.filter((item) => item !== id)
  })
  res.json({ bookmarks: db.bookmarks })
})
