// Checks the hand-edited JSON data files, so a typo there fails the tests instead of breaking the app.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import ingredientList from '../../src/data/ingredients.json'

const recipesDir = path.resolve(__dirname, '../../src/data/recipes')
const recipeFolders = readdirSync(recipesDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)

describe('ingredients.json', () => {
  it('is a list of non-empty, trimmed names', () => {
    expect(Array.isArray(ingredientList)).toBe(true)
    for (const name of ingredientList) {
      expect(typeof name).toBe('string')
      expect(name.trim()).toBe(name)
      expect(name.length).toBeGreaterThan(0)
    }
  })

  it('has no duplicates (ignoring case)', () => {
    const lower = ingredientList.map((name) => name.toLowerCase())
    const duplicates = lower.filter((name, index) => lower.indexOf(name) !== index)
    expect(duplicates).toEqual([])
  })
})

describe('recipes', () => {
  it('has at least one recipe', () => {
    expect(recipeFolders.length).toBeGreaterThan(0)
  })

  describe.each(recipeFolders)('%s', (folder) => {
    const dir = path.join(recipesDir, folder)

    it('has a data.json and an img.png', () => {
      expect(existsSync(path.join(dir, 'data.json'))).toBe(true)
      expect(existsSync(path.join(dir, 'img.png'))).toBe(true)
    })

    it('has the fields the app needs', () => {
      const recipe = JSON.parse(readFileSync(path.join(dir, 'data.json'), 'utf8'))
      expect(recipe).toMatchObject({
        name: expect.any(String),
        cuisine: expect.any(String),
        description: expect.any(String),
      })
      expect(recipe.instructions.length).toBeGreaterThan(0)
      for (const step of recipe.instructions) {
        expect(step).toEqual({ text: expect.any(String), timeRequired: expect.any(Number) })
        expect(Number.isInteger(step.timeRequired) && step.timeRequired >= 0).toBe(true)
      }
      expect(recipe.ingredientList.length).toBeGreaterThan(0)
      for (const item of recipe.ingredientList) {
        expect(item).toEqual({ Ingredient: expect.any(String), amount: expect.any(String) })
      }
    })

    it('has no overall time, since it is worked out from the steps', () => {
      const recipe = JSON.parse(readFileSync(path.join(dir, 'data.json'), 'utf8'))
      expect(recipe).not.toHaveProperty('timeRequired')
    })

    it('only uses ingredients from the master list', () => {
      const recipe = JSON.parse(readFileSync(path.join(dir, 'data.json'), 'utf8'))
      const unknown = recipe.ingredientList
        .map((item: { Ingredient: string }) => item.Ingredient)
        .filter((name: string) => !ingredientList.includes(name))
      expect(unknown).toEqual([])
    })
  })
})
