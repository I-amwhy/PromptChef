import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { beforeEach, describe, expect, it } from 'vitest'
import { DB_PATH, loadDb, updateDb } from '../db.ts'
import { HttpError } from '../httpError.ts'
import { dbPath, setDb } from './helpers.ts'

const readSaved = async () => JSON.parse(await readFile(dbPath(), 'utf8'))

beforeEach(() => setDb(null))

describe('DB_PATH', () => {
  it('uses the DB_PATH environment variable', () => {
    expect(DB_PATH).toBe(process.env.DB_PATH)
  })
})

describe('loadDb', () => {
  it('creates an empty database file the first time', async () => {
    expect(existsSync(dbPath())).toBe(false)
    expect(await loadDb()).toEqual({ pantry: [], bookmarks: [], recipes: [] })
    expect(await readSaved()).toEqual({ pantry: [], bookmarks: [], recipes: [] })
  })

  it('reads the pantry from the file', async () => {
    await setDb({ pantry: ['Eggs', 'Milk'] })
    expect((await loadDb()).pantry).toEqual(['Eggs', 'Milk'])
  })

  it('drops pantry entries that are not strings', async () => {
    await setDb({ pantry: ['Eggs', 42, null, { name: 'x' }, 'Milk'] })
    expect((await loadDb()).pantry).toEqual(['Eggs', 'Milk'])
  })

  it('reads the bookmarks from the file, dropping entries that are not strings', async () => {
    await setDb({ pantry: [], bookmarks: ['beef_tacos', 7, 'pad_thai'] })
    expect((await loadDb()).bookmarks).toEqual(['beef_tacos', 'pad_thai'])
  })

  it('treats missing or malformed bookmarks as empty', async () => {
    await setDb({ pantry: ['Eggs'] })
    expect((await loadDb()).bookmarks).toEqual([])
    await setDb({ pantry: [], bookmarks: 'beef_tacos' })
    expect((await loadDb()).bookmarks).toEqual([])
  })

  it('keeps saved recipes, dropping entries without an id', async () => {
    const recipe = { id: 'soup_123abc', name: 'Soup' }
    await setDb({ recipes: [recipe, { name: 'No id' }, 'junk', null] })
    expect((await loadDb()).recipes).toEqual([recipe])
  })

  it('drops the overall time from recipes saved before steps alone had times', async () => {
    await setDb({ recipes: [{ id: 'soup_123abc', name: 'Soup', timeRequired: 30 }] })
    expect((await loadDb()).recipes).toEqual([{ id: 'soup_123abc', name: 'Soup' }])
  })

  it('treats a missing or malformed pantry as empty', async () => {
    await setDb({})
    expect((await loadDb()).pantry).toEqual([])
    await setDb({ pantry: 'Eggs' })
    expect((await loadDb()).pantry).toEqual([])
    await setDb('null')
    expect((await loadDb()).pantry).toEqual([])
  })

  it('keeps other top-level keys', async () => {
    await setDb({ pantry: [], notes: [1, 2] })
    expect(await loadDb()).toEqual({ pantry: [], bookmarks: [], recipes: [], notes: [1, 2] })
  })

  it('throws a 500 HttpError when the file is not valid JSON', async () => {
    await setDb('{ not json')
    const error = await loadDb().catch((e: unknown) => e)
    expect(error).toBeInstanceOf(HttpError)
    expect(error).toMatchObject({ status: 500, message: 'server/db.json is not valid JSON' })
  })
})

describe('updateDb', () => {
  it('saves the change and returns the new database', async () => {
    const db = await updateDb((data) => data.pantry.push('Eggs'))
    expect(db.pantry).toEqual(['Eggs'])
    expect(await readSaved()).toEqual({ pantry: ['Eggs'], bookmarks: [], recipes: [] })
  })

  it('leaves no temporary file behind', async () => {
    await updateDb((data) => data.pantry.push('Eggs'))
    expect(existsSync(`${dbPath()}.tmp`)).toBe(false)
  })

  it('runs overlapping writes one at a time so none are lost', async () => {
    const names = Array.from({ length: 20 }, (_, i) => `Item ${i}`)
    await Promise.all(names.map((name) => updateDb((data) => data.pantry.push(name))))
    expect((await readSaved()).pantry).toEqual(names)
  })

  it('keeps working after a change throws', async () => {
    await expect(
      updateDb(() => {
        throw new Error('boom')
      }),
    ).rejects.toThrow('boom')
    expect((await updateDb((data) => data.pantry.push('Eggs'))).pantry).toEqual(['Eggs'])
  })
})
