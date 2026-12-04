import { describe, expect, it } from 'vitest'
import type { Recipe } from '../../src/data/recipes'
import { recipes as realRecipes } from '../../src/data/recipes'
import { searchRecipes } from '../../src/data/search'

// Steps taking these many minutes each.
const steps = (...minutes: number[]) => minutes.map((timeRequired) => ({ text: 'Cook', timeRequired }))

function recipe(name: string, ingredients: string[], extra: Partial<Recipe> = {}): Recipe {
  return {
    id: name.toLowerCase().replace(/\W+/g, '_'),
    name,
    cuisine: 'Test',
    description: '',
    instructions: steps(30),
    ingredientList: ingredients.map((Ingredient) => ({ Ingredient, amount: '1' })),
    image: '',
    ...extra,
  }
}

const names = (found: Recipe[]) => found.map((r) => r.name)

describe('ingredient filters', () => {
  const recipes = [
    recipe('Paprika spaghetti', ['Paprika', 'Spaghetti']),
    recipe('Paprika apples', ['Paprika', 'Apple']),
    recipe('Spaghetti apples', ['Spaghetti', 'Apple']),
    recipe('Paprika spaghetti apples', ['Paprika', 'Spaghetti', 'Apple', 'Cinnamon']),
    recipe('Cinnamon sugar', ['Cinnamon', 'Sugar']),
  ]

  it('only finds recipes that have every picked ingredient, whatever else they use', () => {
    expect(names(searchRecipes(recipes, { ingredients: ['Paprika', 'Spaghetti'] }))).toEqual([
      'Paprika spaghetti',
      'Paprika spaghetti apples',
    ])
    expect(names(searchRecipes(recipes, { ingredients: ['Paprika', 'Spaghetti', 'Apple'] }))).toEqual([
      'Paprika spaghetti apples',
    ])
  })

  it('finds every recipe with a single picked ingredient', () => {
    expect(names(searchRecipes(recipes, { ingredients: ['Apple'] }))).toEqual([
      'Paprika apples',
      'Spaghetti apples',
      'Paprika spaghetti apples',
    ])
  })

  it('finds nothing when no recipe has all the picked ingredients', () => {
    expect(searchRecipes(recipes, { ingredients: ['Sugar', 'Paprika'] })).toEqual([])
  })

  it('ignores case in ingredient names', () => {
    expect(searchRecipes(recipes, { ingredients: ['paprika', 'SPAGHETTI'] })).toHaveLength(2)
  })

  it('does not filter by ingredient when none are picked', () => {
    expect(searchRecipes(recipes, {})).toHaveLength(recipes.length)
  })
})

describe('text search', () => {
  const recipes = [
    recipe('Beef Tacos', ['Beef'], { cuisine: 'Mexican', instructions: steps(10, 15), description: 'Crispy shells' }),
    recipe('Pad Thai', ['Rice noodles'], {
      cuisine: 'Thai',
      instructions: steps(30),
      description: 'Sweet and tangy noodles',
    }),
    recipe('Mushroom Risotto', ['Arborio rice'], {
      cuisine: 'Italian',
      instructions: steps(20, 20, 5),
      description: 'Creamy rice',
    }),
  ]

  it('returns every recipe for an empty query', () => {
    expect(searchRecipes(recipes, { query: '   ' })).toHaveLength(3)
  })

  it('checks the name, description and cuisine, ignoring case', () => {
    expect(names(searchRecipes(recipes, { query: 'tacos' }))).toEqual(['Beef Tacos'])
    expect(names(searchRecipes(recipes, { query: 'CREAMY' }))).toEqual(['Mushroom Risotto'])
    expect(names(searchRecipes(recipes, { query: 'thai' }))).toEqual(['Pad Thai'])
  })

  it('treats a number as a time limit in minutes, against the steps added up', () => {
    expect(names(searchRecipes(recipes, { query: '30' }))).toEqual(['Beef Tacos', 'Pad Thai'])
    expect(names(searchRecipes(recipes, { query: '25 min' }))).toEqual(['Beef Tacos'])
    expect(searchRecipes(recipes, { query: '45mins' })).toHaveLength(3)
  })

  it('needs every word to match', () => {
    expect(names(searchRecipes(recipes, { query: 'italian rice' }))).toEqual(['Mushroom Risotto'])
    expect(searchRecipes(recipes, { query: 'italian tacos' })).toEqual([])
    expect(names(searchRecipes(recipes, { query: 'noodles 30' }))).toEqual(['Pad Thai'])
  })

  it('combines the query with the ingredient filters', () => {
    expect(names(searchRecipes(recipes, { query: 'rice', ingredients: ['Arborio rice'] }))).toEqual([
      'Mushroom Risotto',
    ])
  })
})

describe('searching the real recipes', () => {
  it('finds recipes by cuisine', () => {
    const found = searchRecipes(realRecipes, { query: 'italian' })
    expect(found.length).toBeGreaterThan(0)
    for (const r of found) expect(r.cuisine).toBe('Italian')
  })

  it('finds recipes that use the picked ingredients', () => {
    const found = searchRecipes(realRecipes, { ingredients: ['Eggs', 'Spaghetti'] })
    expect(found.map((r) => r.id)).toEqual(['spaghetti_carbonara'])
  })
})
