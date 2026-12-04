import { readdirSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { featuredRecipes, getRecipe, pickRandom, recipeMeta, recipes, totalTime } from '../../src/data/recipes'

const recipeFolders = readdirSync(path.resolve(__dirname, '../../src/data/recipes'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)

// A seeded random number generator so the shuffle tests are repeatable.
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

describe('recipes', () => {
  it('loads one recipe per folder, using the folder name as its id', () => {
    expect(recipes.map((r) => r.id).sort()).toEqual([...recipeFolders].sort())
  })

  it('gives every recipe its image', () => {
    for (const recipe of recipes) {
      expect(recipe.image).toMatch(/img\.png/)
    }
  })
})

describe('pickRandom', () => {
  const items = Array.from({ length: 15 }, (_, i) => i)

  it('picks between min and max distinct items from the list', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const picked = pickRandom(items, 3, 5, seeded(seed))
      expect(picked.length).toBeGreaterThanOrEqual(3)
      expect(picked.length).toBeLessThanOrEqual(5)
      expect(new Set(picked).size).toBe(picked.length)
      for (const item of picked) expect(items).toContain(item)
    }
  })

  it('uses every count from min to max and varies which items it picks', () => {
    const counts = new Set<number>()
    const firstPicks = new Set<number>()
    for (let seed = 1; seed <= 200; seed++) {
      const picked = pickRandom(items, 3, 5, seeded(seed))
      counts.add(picked.length)
      firstPicks.add(picked[0])
    }
    expect([...counts].sort()).toEqual([3, 4, 5])
    expect(firstPicks.size).toBeGreaterThan(5)
  })

  it('returns everything when the list is shorter than min', () => {
    expect(pickRandom([1, 2], 3, 5).sort()).toEqual([1, 2])
  })

  it('leaves the original list alone', () => {
    const copy = [...items]
    pickRandom(items, 3, 5)
    expect(items).toEqual(copy)
  })
})

describe('featuredRecipes', () => {
  it('is 3 to 5 different recipes', () => {
    expect(featuredRecipes.length).toBeGreaterThanOrEqual(3)
    expect(featuredRecipes.length).toBeLessThanOrEqual(5)
    expect(new Set(featuredRecipes.map((r) => r.id)).size).toBe(featuredRecipes.length)
  })
})

describe('totalTime', () => {
  it("adds up the steps' times", () => {
    const instructions = [
      { text: 'a', timeRequired: 8 },
      { text: 'b', timeRequired: 0 },
      { text: 'c', timeRequired: 4 },
    ]
    expect(totalTime({ instructions })).toBe(12)
  })

  it('is 0 with no steps', () => {
    expect(totalTime({ instructions: [] })).toBe(0)
  })

  it('gives the built-in recipes the totals they had before the overall time was removed', () => {
    expect(totalTime(getRecipe('shakshuka')!)).toBe(26)
    expect(totalTime(getRecipe('chili_con_carne')!)).toBe(62)
  })
})

describe('recipeMeta', () => {
  it('shows the cuisine and total time', () => {
    expect(recipeMeta(getRecipe('spaghetti_carbonara')!)).toBe('Italian · 20 min')
  })

  it('leaves out a missing cuisine', () => {
    const recipe = { ...getRecipe('spaghetti_carbonara')!, cuisine: '' }
    expect(recipeMeta(recipe)).toBe('20 min')
  })
})
