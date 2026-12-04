// Integration tests: the real Express app over real HTTP, backed by a temporary db.json and uploads folder.
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { dbPath, setDb, startServer } from './helpers.ts'

let server: Awaited<ReturnType<typeof startServer>>

beforeAll(async () => {
  server = await startServer()
})
afterAll(() => server.close())
beforeEach(() => setDb({ pantry: [], bookmarks: [], recipes: [] }))

type Answer = { recipe?: Record<string, unknown>; recipes?: Record<string, unknown>[]; error?: string; url?: string }

async function call(method: string, urlPath: string, body?: unknown) {
  const response = await fetch(`${server.url}${urlPath}`, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: response.status, body: (await response.json()) as Answer }
}

async function upload(bytes: Buffer | string, type: string) {
  const response = await fetch(`${server.url}/api/images`, {
    method: 'POST',
    headers: { 'Content-Type': type },
    body: bytes,
  })
  return { status: response.status, body: (await response.json()) as Answer }
}

const saved = async () => JSON.parse(await readFile(dbPath(), 'utf8'))
const uploadedFile = (url: string) => path.join(process.env.UPLOADS_DIR!, path.basename(url))

const validRecipe = () => ({
  name: "Grandma's Lasagna",
  cuisine: 'Italian',
  description: 'Layers of pasta, sauce and cheese.',
  image: '',
  ingredientList: [
    { Ingredient: 'Lasagna noodles', amount: '12 sheets' },
    { Ingredient: 'Ricotta', amount: '' },
  ],
  instructions: [
    { text: 'Make the sauce', timeRequired: 30 },
    { text: 'Layer and bake', timeRequired: 45 },
    { text: 'Serve', timeRequired: 0 },
  ],
})

const create = (recipe: unknown) => call('POST', '/api/recipes', recipe)

describe('POST /api/recipes', () => {
  it('saves the recipe with a new id and answers 201 with it', async () => {
    const { status, body } = await create(validRecipe())
    expect(status).toBe(201)
    expect(body.recipe).toMatchObject({ ...validRecipe(), id: expect.stringMatching(/^grandmas_lasagna_[0-9a-f]{6}$/) })
    expect((await saved()).recipes).toEqual([body.recipe])
  })

  it('stores no overall time, only the steps’ times, even when one is sent', async () => {
    const { body } = await create({ ...validRecipe(), timeRequired: 999 })
    expect(body.recipe).not.toHaveProperty('timeRequired')
    expect((await saved()).recipes[0]).not.toHaveProperty('timeRequired')
  })

  it('gives every recipe its own id, even with the same name', async () => {
    const first = await create(validRecipe())
    const second = await create(validRecipe())
    expect(first.body.recipe?.id).not.toBe(second.body.recipe?.id)
  })

  it('trims text and fills in optional fields', async () => {
    const { body } = await create({
      name: '  Toast  ',
      ingredientList: [{ Ingredient: ' Bread ' }],
      instructions: [{ text: ' Toast it ', timeRequired: 3 }],
    })
    expect(body.recipe).toMatchObject({
      name: 'Toast',
      cuisine: '',
      description: '',
      image: '',
      ingredientList: [{ Ingredient: 'Bread', amount: '' }],
      instructions: [{ text: 'Toast it', timeRequired: 3 }],
    })
  })

  it('makes an id even when the name has no letters or numbers', async () => {
    const recipe = { ...validRecipe(), name: '!!!' }
    expect((await create(recipe)).body.recipe?.id).toMatch(/^recipe_[0-9a-f]{6}$/)
  })

  it.each([
    ['no name', { name: '' }, 'Name is required'],
    ['a name over 100 characters', { name: 'x'.repeat(101) }, 'Name must be at most 100 characters'],
    ['a name that is not text', { name: 42 }, 'Name must be text'],
    ['no ingredients', { ingredientList: [] }, 'Add at least one ingredient'],
    ['no steps', { instructions: [] }, 'Add at least one step'],
    [
      'an ingredient listed twice',
      { ingredientList: [{ Ingredient: 'Eggs' }, { Ingredient: 'eggs' }] },
      'eggs is listed twice',
    ],
    ['a blank step', { instructions: [{ text: ' ', timeRequired: 1 }] }, 'Step 1 is required'],
    [
      'a step with a negative time',
      { instructions: [{ text: 'Wait', timeRequired: -5 }] },
      "Step 1's time must be a whole number of minutes from 0 to 1440",
    ],
    [
      'a step with a fractional time',
      { instructions: [{ text: 'Wait', timeRequired: 1.5 }] },
      "Step 1's time must be a whole number of minutes from 0 to 1440",
    ],
    [
      'a step with no time',
      { instructions: [{ text: 'Wait' }] },
      "Step 1's time must be a whole number of minutes from 0 to 1440",
    ],
    ['a photo from somewhere else', { image: 'https://example.com/x.jpg' }, 'The photo must be one uploaded to /api/images'],
  ])('rejects %s with 400', async (_label, change, error) => {
    expect(await create({ ...validRecipe(), ...change })).toEqual({ status: 400, body: { error } })
    expect((await saved()).recipes).toEqual([])
  })

  it('rejects a recipe with too many steps', async () => {
    const instructions = Array.from({ length: 51 }, () => ({ text: 'Stir', timeRequired: 1 }))
    expect((await create({ ...validRecipe(), instructions })).status).toBe(400)
  })
})

describe('GET /api/recipes', () => {
  it('lists the saved recipes in the order they were made', async () => {
    const first = (await create(validRecipe())).body.recipe
    const second = (await create({ ...validRecipe(), name: 'Toast' })).body.recipe
    expect(await call('GET', '/api/recipes')).toEqual({ status: 200, body: { recipes: [first, second] } })
  })

  it('is empty for a database saved before recipes existed', async () => {
    await setDb({ pantry: ['Eggs'] })
    expect((await call('GET', '/api/recipes')).body).toEqual({ recipes: [] })
  })
})

describe('PUT /api/recipes/:id', () => {
  it('replaces the recipe, keeping its id and place in the list', async () => {
    const first = (await create(validRecipe())).body.recipe!
    const second = (await create({ ...validRecipe(), name: 'Toast' })).body.recipe!
    const changed = {
      ...validRecipe(),
      name: 'Lasagna for Two',
      instructions: [{ text: 'Bake it', timeRequired: 40 }],
    }
    const { status, body } = await call('PUT', `/api/recipes/${first.id}`, changed)
    expect(status).toBe(200)
    expect(body.recipe).toEqual({ ...changed, id: first.id })
    expect((await saved()).recipes).toEqual([body.recipe, second])
  })

  it('checks the changes like a new recipe', async () => {
    const recipe = (await create(validRecipe())).body.recipe!
    expect(await call('PUT', `/api/recipes/${recipe.id}`, { ...validRecipe(), name: ' ' })).toEqual({
      status: 400,
      body: { error: 'Name is required' },
    })
    expect((await saved()).recipes).toEqual([recipe])
  })

  it('deletes the old photo when it is replaced', async () => {
    const oldUrl = (await upload(Buffer.from('old'), 'image/jpeg')).body.url!
    const newUrl = (await upload(Buffer.from('new'), 'image/jpeg')).body.url!
    const recipe = (await create({ ...validRecipe(), image: oldUrl })).body.recipe!
    await call('PUT', `/api/recipes/${recipe.id}`, { ...validRecipe(), image: newUrl })
    expect(existsSync(uploadedFile(oldUrl))).toBe(false)
    expect(existsSync(uploadedFile(newUrl))).toBe(true)
  })

  it('deletes the photo when it is removed, and keeps it when unchanged', async () => {
    const url = (await upload(Buffer.from('photo'), 'image/jpeg')).body.url!
    const recipe = (await create({ ...validRecipe(), image: url })).body.recipe!
    await call('PUT', `/api/recipes/${recipe.id}`, { ...validRecipe(), image: url, name: 'Renamed' })
    expect(existsSync(uploadedFile(url))).toBe(true)
    await call('PUT', `/api/recipes/${recipe.id}`, { ...validRecipe(), image: '' })
    expect(existsSync(uploadedFile(url))).toBe(false)
  })

  it('answers 404 for a recipe that does not exist', async () => {
    expect(await call('PUT', '/api/recipes/nope', validRecipe())).toEqual({
      status: 404,
      body: { error: 'That recipe does not exist' },
    })
  })
})

describe('DELETE /api/recipes/:id', () => {
  it('deletes the recipe, its photo and any bookmark of it', async () => {
    const { url } = (await upload(Buffer.from('fake jpeg bytes'), 'image/jpeg')).body
    const recipe = (await create({ ...validRecipe(), image: url })).body.recipe!
    const other = (await create({ ...validRecipe(), name: 'Toast' })).body.recipe!
    await call('POST', '/api/bookmarks', { id: recipe.id })
    await call('POST', '/api/bookmarks', { id: 'beef_tacos' })
    expect(existsSync(uploadedFile(url!))).toBe(true)

    expect(await call('DELETE', `/api/recipes/${recipe.id}`)).toEqual({ status: 200, body: { recipes: [other] } })
    expect((await saved()).bookmarks).toEqual(['beef_tacos'])
    expect(existsSync(uploadedFile(url!))).toBe(false)
  })

  it('answers 404 for a recipe that does not exist', async () => {
    expect(await call('DELETE', '/api/recipes/nope')).toEqual({
      status: 404,
      body: { error: 'That recipe does not exist' },
    })
  })
})

describe('POST /api/images', () => {
  it('saves the photo and serves it at the URL it answers with', async () => {
    const { status, body } = await upload(Buffer.from('fake png bytes'), 'image/png')
    expect(status).toBe(201)
    expect(body.url).toMatch(/^\/api\/images\/[0-9a-f-]{36}\.png$/)

    const served = await fetch(`${server.url}${body.url}`)
    expect(served.status).toBe(200)
    expect(served.headers.get('content-type')).toBe('image/png')
    expect(await served.text()).toBe('fake png bytes')
  })

  it.each([
    ['a type that is not an image', 'text/plain'],
    ['an image type it does not take', 'image/svg+xml'],
  ])('rejects %s with 400', async (_label, type) => {
    expect(await upload('hello', type)).toEqual({ status: 400, body: { error: 'Upload a JPEG, PNG, WebP or GIF image' } })
  })

  it('rejects an empty upload with 400', async () => {
    expect((await upload(Buffer.alloc(0), 'image/jpeg')).status).toBe(400)
  })

  it('rejects a photo over 10 MB with 413', async () => {
    expect((await upload(Buffer.alloc(10 * 1024 * 1024 + 1), 'image/jpeg')).status).toBe(413)
  })

  it('answers 404 for a photo that does not exist', async () => {
    expect((await fetch(`${server.url}/api/images/nope.jpg`)).status).toBe(404)
  })
})
