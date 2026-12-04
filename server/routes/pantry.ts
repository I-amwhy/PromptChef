import { Router } from 'express'
import { loadDb, updateDb } from '../db.ts'
import { HttpError } from '../httpError.ts'

// Mounted at /api/pantry. Every route answers with the whole pantry: { pantry: [...] }.
export const pantryRouter = Router()

function ingredientName(value: unknown): string {
  const name = typeof value === 'string' ? value.trim() : ''
  if (!name || name.length > 100) throw new HttpError(400, 'Ingredient name must be 1–100 characters')
  return name
}

const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

// GET /api/pantry
pantryRouter.get('/', async (_req, res) => {
  const db = await loadDb()
  res.json({ pantry: db.pantry })
})

// POST /api/pantry { "name": "Eggs" } → adds it (once)
pantryRouter.post('/', async (req, res) => {
  const name = ingredientName(req.body?.name)
  const db = await updateDb((data) => {
    if (!data.pantry.some((item) => sameName(item, name))) data.pantry.push(name)
  })
  res.json({ pantry: db.pantry })
})

// DELETE /api/pantry/Eggs → removes it
pantryRouter.delete('/:name', async (req, res) => {
  const name = ingredientName(req.params.name)
  const db = await updateDb((data) => {
    data.pantry = data.pantry.filter((item) => !sameName(item, name))
  })
  res.json({ pantry: db.pantry })
})
