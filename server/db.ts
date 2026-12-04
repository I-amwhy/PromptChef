// The "database": a single JSON file, server/db.json.
// It's read fresh on every request, so you can edit it by hand while the server runs.
import { readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { HttpError } from './httpError.ts'

// Set DB_PATH to use another file (the tests point it at a temporary one).
export const DB_PATH = process.env.DB_PATH ?? path.join(path.dirname(fileURLToPath(import.meta.url)), 'db.json')

// A recipe made in the app, in the same shape as the built-in ones in client/src/data/recipes.
// image is the URL of its uploaded photo (/api/images/...), or '' when it has none.
// Like the built-in ones, it has no overall time: each step has its own, and the app adds them up.
export type UserRecipe = {
  id: string
  name: string
  cuisine: string
  description: string
  image: string
  ingredientList: { Ingredient: string; amount: string }[]
  instructions: { text: string; timeRequired: number }[]
}

// pantry: ingredient names. bookmarks: ids of bookmarked recipes (a built-in recipe's folder name,
// e.g. "beef_tacos", or a user recipe's id). recipes: recipes made in the app.
type Database = { pantry: string[]; bookmarks: string[]; recipes: UserRecipe[] }

// What db.json starts as the first time the server runs.
const EMPTY_DB: Database = { pantry: [], bookmarks: [], recipes: [] }

// Anything that isn't a list of strings is treated as an empty list.
const stringList = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item) => typeof item === 'string') : []

// Recipes are checked when they're saved, so this only drops entries that are clearly broken,
// and the overall time that recipes saved before it was dropped still carry.
const recipeList = (value: unknown): UserRecipe[] =>
  Array.isArray(value)
    ? value
        .filter((item) => typeof item === 'object' && item !== null && typeof item.id === 'string')
        .map(({ timeRequired: _overallTime, ...recipe }) => recipe)
    : []

export async function loadDb(): Promise<Database> {
  let text: string
  try {
    text = await readFile(DB_PATH, 'utf8')
  } catch (error) {
    if ((error as { code?: string }).code !== 'ENOENT') throw error
    text = `${JSON.stringify(EMPTY_DB, null, 2)}\n`
    await writeFile(DB_PATH, text)
  }

  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new HttpError(500, 'server/db.json is not valid JSON')
  }

  const saved = data as Partial<Record<keyof Database, unknown>> | null
  return {
    ...(data as object),
    pantry: stringList(saved?.pantry),
    bookmarks: stringList(saved?.bookmarks),
    recipes: recipeList(saved?.recipes),
  }
}

// Writes run one at a time so two quick changes can't overwrite each other.
let writeQueue: Promise<unknown> = Promise.resolve()

export function updateDb(change: (db: Database) => void): Promise<Database> {
  const run = writeQueue.then(async () => {
    const db = await loadDb()
    change(db)
    // Write to a temporary file first, so a crash mid-write can't leave db.json half-written.
    const tempPath = `${DB_PATH}.tmp`
    await writeFile(tempPath, `${JSON.stringify(db, null, 2)}\n`)
    await rename(tempPath, DB_PATH)
    return db
  })
  writeQueue = run.catch(() => {})
  return run
}
