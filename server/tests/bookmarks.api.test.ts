// Integration tests: the real Express app over real HTTP, backed by a temporary db.json.
import { readFile } from 'node:fs/promises'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { dbPath, setDb, startServer } from './helpers.ts'

let server: Awaited<ReturnType<typeof startServer>>

beforeAll(async () => {
  server = await startServer()
})
afterAll(() => server.close())
beforeEach(() => setDb({ pantry: [], bookmarks: [] }))

async function call(method: string, path: string, body?: unknown) {
  const response = await fetch(`${server.url}${path}`, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: response.status, body: (await response.json()) as { bookmarks: string[]; error?: string } }
}

const add = (id: unknown) => call('POST', '/api/bookmarks', { id })
const saved = async () => JSON.parse(await readFile(dbPath(), 'utf8'))

describe('GET /api/bookmarks', () => {
  it('returns the saved bookmarks', async () => {
    await setDb({ pantry: [], bookmarks: ['beef_tacos', 'pad_thai'] })
    expect(await call('GET', '/api/bookmarks')).toEqual({ status: 200, body: { bookmarks: ['beef_tacos', 'pad_thai'] } })
  })

  it('is empty for a database saved before bookmarks existed', async () => {
    await setDb({ pantry: ['Eggs'] })
    expect(await call('GET', '/api/bookmarks')).toEqual({ status: 200, body: { bookmarks: [] } })
  })
})

describe('POST /api/bookmarks', () => {
  it('bookmarks a recipe and saves it to disk', async () => {
    expect(await add('beef_tacos')).toEqual({ status: 200, body: { bookmarks: ['beef_tacos'] } })
    expect((await saved()).bookmarks).toEqual(['beef_tacos'])
  })

  it('does not bookmark the same recipe twice', async () => {
    await add('beef_tacos')
    expect((await add('beef_tacos')).body.bookmarks).toEqual(['beef_tacos'])
  })

  it('keeps the order recipes were bookmarked in', async () => {
    await add('pad_thai')
    expect((await add('beef_tacos')).body.bookmarks).toEqual(['pad_thai', 'beef_tacos'])
  })

  it('leaves the pantry alone', async () => {
    await setDb({ pantry: ['Eggs'], bookmarks: [] })
    await add('beef_tacos')
    expect(await saved()).toMatchObject({ pantry: ['Eggs'], bookmarks: ['beef_tacos'] })
  })

  it.each([
    ['an empty id', ''],
    ['a blank id', '   '],
    ['an id over 100 characters', 'x'.repeat(101)],
    ['a number', 42],
    ['no id', undefined],
  ])('rejects %s with 400', async (_label, id) => {
    expect(await add(id)).toEqual({ status: 400, body: { error: 'Recipe id must be 1–100 characters' } })
  })
})

describe('DELETE /api/bookmarks/:id', () => {
  beforeEach(() => setDb({ pantry: [], bookmarks: ['beef_tacos', 'pad_thai'] }))

  it('removes the bookmark', async () => {
    expect(await call('DELETE', '/api/bookmarks/beef_tacos')).toEqual({ status: 200, body: { bookmarks: ['pad_thai'] } })
    expect((await saved()).bookmarks).toEqual(['pad_thai'])
  })

  it('does nothing when the recipe is not bookmarked', async () => {
    expect((await call('DELETE', '/api/bookmarks/shakshuka')).body.bookmarks).toEqual(['beef_tacos', 'pad_thai'])
  })

  it('rejects a blank id with 400', async () => {
    expect((await call('DELETE', '/api/bookmarks/%20')).status).toBe(400)
  })
})
