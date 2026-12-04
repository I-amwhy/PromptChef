// Integration tests: the real Express app over real HTTP, backed by a temporary db.json.
import { readFile } from 'node:fs/promises'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { dbPath, setDb, startServer } from './helpers.ts'

let server: Awaited<ReturnType<typeof startServer>>

beforeAll(async () => {
  server = await startServer()
})
afterAll(() => server.close())
beforeEach(() => setDb({ pantry: [] }))

// Sends a request; a string body is sent as-is (to test malformed JSON), anything else as JSON.
async function call(method: string, path: string, body?: unknown) {
  const response = await fetch(`${server.url}${path}`, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  })
  return { status: response.status, body: (await response.json()) as { pantry: string[]; error?: string } }
}

const add = (name: unknown) => call('POST', '/api/pantry', { name })

describe('GET /api/pantry', () => {
  it('returns the saved pantry', async () => {
    await setDb({ pantry: ['Eggs', 'Milk'] })
    expect(await call('GET', '/api/pantry')).toEqual({ status: 200, body: { pantry: ['Eggs', 'Milk'] } })
  })

  it('creates the database on first use', async () => {
    await setDb(null)
    expect(await call('GET', '/api/pantry')).toEqual({ status: 200, body: { pantry: [] } })
  })

  it('answers 500 with a clear message when db.json is broken', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    await setDb('{ broken')
    expect(await call('GET', '/api/pantry')).toEqual({
      status: 500,
      body: { error: 'server/db.json is not valid JSON' },
    })
    consoleError.mockRestore()
  })
})

describe('POST /api/pantry', () => {
  it('adds an ingredient and saves it to disk', async () => {
    expect(await add('Eggs')).toEqual({ status: 200, body: { pantry: ['Eggs'] } })
    expect(JSON.parse(await readFile(dbPath(), 'utf8')).pantry).toEqual(['Eggs'])
  })

  it('trims whitespace from the name', async () => {
    expect((await add('  Eggs  ')).body.pantry).toEqual(['Eggs'])
  })

  it('does not add the same ingredient twice, ignoring case', async () => {
    await add('Eggs')
    expect((await add('eggs')).body.pantry).toEqual(['Eggs'])
  })

  it('keeps the order ingredients were added in', async () => {
    await add('Milk')
    await add('Eggs')
    expect((await add('Butter')).body.pantry).toEqual(['Milk', 'Eggs', 'Butter'])
  })

  it.each([
    ['an empty name', ''],
    ['a blank name', '   '],
    ['a name over 100 characters', 'x'.repeat(101)],
    ['a number', 42],
    ['no name', undefined],
  ])('rejects %s with 400', async (_label, name) => {
    expect(await add(name)).toEqual({ status: 400, body: { error: 'Ingredient name must be 1–100 characters' } })
  })

  it('accepts a name of exactly 100 characters', async () => {
    expect((await add('x'.repeat(100))).status).toBe(200)
  })

  it('rejects a request with no body', async () => {
    expect((await call('POST', '/api/pantry')).status).toBe(400)
  })

  it('rejects malformed JSON with 400', async () => {
    const result = await call('POST', '/api/pantry', '{ "name": ')
    expect(result.status).toBe(400)
    expect(result.body).toHaveProperty('error')
  })

  it('keeps every ingredient when many are added at once', async () => {
    const names = Array.from({ length: 15 }, (_, i) => `Item ${i}`)
    await Promise.all(names.map((name) => add(name)))
    const { body } = await call('GET', '/api/pantry')
    expect([...body.pantry].sort()).toEqual([...names].sort())
  })
})

describe('DELETE /api/pantry/:name', () => {
  beforeEach(() => setDb({ pantry: ['Eggs', 'Olive oil', 'Milk'] }))

  it('removes the ingredient', async () => {
    expect(await call('DELETE', '/api/pantry/Eggs')).toEqual({ status: 200, body: { pantry: ['Olive oil', 'Milk'] } })
  })

  it('matches names ignoring case', async () => {
    expect((await call('DELETE', '/api/pantry/MILK')).body.pantry).toEqual(['Eggs', 'Olive oil'])
  })

  it('handles URL-encoded names', async () => {
    const result = await call('DELETE', `/api/pantry/${encodeURIComponent('Olive oil')}`)
    expect(result.body.pantry).toEqual(['Eggs', 'Milk'])
  })

  it('does nothing when the ingredient is not in the pantry', async () => {
    expect(await call('DELETE', '/api/pantry/Caviar')).toEqual({
      status: 200,
      body: { pantry: ['Eggs', 'Olive oil', 'Milk'] },
    })
  })

  it('rejects a blank name with 400', async () => {
    expect((await call('DELETE', '/api/pantry/%20')).status).toBe(400)
  })
})

describe('unknown routes', () => {
  it('answers 404 as JSON', async () => {
    expect(await call('GET', '/api/nope')).toEqual({ status: 404, body: { error: 'Not found' } })
  })
})
