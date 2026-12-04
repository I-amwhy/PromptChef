import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { loadDb, updateDb } from '../db.ts'
import type { UserRecipe } from '../db.ts'
import { HttpError } from '../httpError.ts'
import { deleteImage, IMAGE_URL_PREFIX } from '../uploads.ts'

// Mounted at /api/recipes: the recipes made in the app.
export const recipesRouter = Router()

export const LIMITS = {
  name: 100,
  cuisine: 50,
  description: 1000,
  ingredients: 50,
  ingredientName: 100,
  amount: 50,
  steps: 50,
  stepText: 500,
  stepMinutes: 24 * 60,
}

function text(value: unknown, label: string, max: number, required: boolean): string {
  if (value !== undefined && typeof value !== 'string') throw new HttpError(400, `${label} must be text`)
  const trimmed = (value ?? '').trim()
  if (required && !trimmed) throw new HttpError(400, `${label} is required`)
  if (trimmed.length > max) throw new HttpError(400, `${label} must be at most ${max} characters`)
  return trimmed
}

function list(value: unknown, label: string, max: number): unknown[] {
  if (!Array.isArray(value) || value.length === 0) throw new HttpError(400, `Add at least one ${label}`)
  if (value.length > max) throw new HttpError(400, `A recipe can have at most ${max} ${label}s`)
  return value
}

const field = (item: unknown, key: string) =>
  typeof item === 'object' && item !== null ? (item as Record<string, unknown>)[key] : undefined

// Checks a recipe sent by the app and returns it cleaned up, without an id.
// Only the steps have times; an overall time sent along is ignored, as the app adds up the steps.
export function parseRecipe(body: unknown): Omit<UserRecipe, 'id'> {
  const ingredientList = list(field(body, 'ingredientList'), 'ingredient', LIMITS.ingredients).map((item, i) => ({
    Ingredient: text(field(item, 'Ingredient'), `Ingredient ${i + 1}`, LIMITS.ingredientName, true),
    amount: text(field(item, 'amount'), `The amount of ingredient ${i + 1}`, LIMITS.amount, false),
  }))
  const names = ingredientList.map((item) => item.Ingredient.toLowerCase())
  const repeated = ingredientList.find((_, i) => names.indexOf(names[i]) !== i)
  if (repeated) throw new HttpError(400, `${repeated.Ingredient} is listed twice`)

  const instructions = list(field(body, 'instructions'), 'step', LIMITS.steps).map((step, i) => {
    const minutes = field(step, 'timeRequired')
    if (typeof minutes !== 'number' || !Number.isInteger(minutes) || minutes < 0 || minutes > LIMITS.stepMinutes) {
      throw new HttpError(400, `Step ${i + 1}'s time must be a whole number of minutes from 0 to ${LIMITS.stepMinutes}`)
    }
    return { text: text(field(step, 'text'), `Step ${i + 1}`, LIMITS.stepText, true), timeRequired: minutes }
  })

  const image = field(body, 'image') ?? ''
  if (typeof image !== 'string' || (image !== '' && !image.startsWith(IMAGE_URL_PREFIX))) {
    throw new HttpError(400, 'The photo must be one uploaded to /api/images')
  }

  return {
    name: text(field(body, 'name'), 'Name', LIMITS.name, true),
    cuisine: text(field(body, 'cuisine'), 'Cuisine', LIMITS.cuisine, false),
    description: text(field(body, 'description'), 'Description', LIMITS.description, false),
    image,
    ingredientList,
    instructions,
  }
}

// e.g. "Grandma's Lasagna" → "grandmas_lasagna_3f9a1c". The random end keeps ids unique and apart
// from the built-in recipes' folder names.
function newId(name: string) {
  const slug = name
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40)
  return `${slug || 'recipe'}_${randomUUID().slice(0, 6)}`
}

// GET /api/recipes → { recipes: [...] }
recipesRouter.get('/', async (_req, res) => {
  const db = await loadDb()
  res.json({ recipes: db.recipes })
})

// POST /api/recipes { name, cuisine, description, image, ingredientList, instructions }
// → 201 { recipe: the saved recipe, with its new id and total time }
recipesRouter.post('/', async (req, res) => {
  const recipe: UserRecipe = { id: '', ...parseRecipe(req.body) }
  recipe.id = newId(recipe.name)
  await updateDb((data) => {
    data.recipes.push(recipe)
  })
  res.status(201).json({ recipe })
})

// PUT /api/recipes/:id with the same fields as POST → replaces the recipe, keeping its id;
// answers { recipe }. A photo that was replaced or removed is deleted.
recipesRouter.put('/:id', async (req, res) => {
  const recipe: UserRecipe = { id: req.params.id, ...parseRecipe(req.body) }
  let oldImage = ''
  await updateDb((data) => {
    const index = data.recipes.findIndex((item) => item.id === recipe.id)
    if (index === -1) throw new HttpError(404, 'That recipe does not exist')
    oldImage = data.recipes[index].image
    data.recipes[index] = recipe
  })
  if (oldImage && oldImage !== recipe.image) await deleteImage(oldImage)
  res.json({ recipe })
})

// DELETE /api/recipes/:id → deletes the recipe, its photo and any bookmark of it; answers { recipes: [...] }
recipesRouter.delete('/:id', async (req, res) => {
  let removed: UserRecipe | undefined
  const db = await updateDb((data) => {
    removed = data.recipes.find((recipe) => recipe.id === req.params.id)
    if (!removed) throw new HttpError(404, 'That recipe does not exist')
    data.recipes = data.recipes.filter((recipe) => recipe !== removed)
    data.bookmarks = data.bookmarks.filter((id) => id !== removed!.id)
  })
  if (removed?.image) await deleteImage(removed.image)
  res.json({ recipes: db.recipes })
})
