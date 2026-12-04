import { describe, expect, it } from 'vitest'
import { searchIngredients } from '../../src/data/ingredients'
import ingredientList from '../../src/data/ingredients.json'

describe('searchIngredients', () => {
  it('returns nothing for an empty or blank query', () => {
    expect(searchIngredients('')).toEqual([])
    expect(searchIngredients('   ')).toEqual([])
  })

  it('ignores case and surrounding spaces', () => {
    expect(searchIngredients('  EGG ')).toEqual(searchIngredients('egg'))
  })

  it('lists names that start with the query before names that only contain it', () => {
    expect(searchIngredients('apple')).toEqual(['Apple', 'Apple cider vinegar', 'Pineapple'])
  })

  it('lists names with a word starting with the query between the two', () => {
    expect(searchIngredients('rice')).toEqual([
      'Rice',
      'Rice noodles',
      'Rice vinegar',
      'Arborio rice',
      'Basmati rice',
      'Brown rice',
      'Jasmine rice',
    ])
  })

  it('treats a hyphen as the start of a word', () => {
    expect(searchIngredients('purpose')).toEqual(['All-purpose flour'])
  })

  it('sorts alphabetically within each group', () => {
    expect(searchIngredients('oil')).toEqual(['Canola oil', 'Coconut oil', 'Olive oil', 'Sesame oil', 'Vegetable oil'])
  })

  it('leaves out excluded names', () => {
    expect(searchIngredients('egg', ['Eggs'])).toEqual(['Egg noodles', 'Eggplant'])
  })

  it('returns at most 8 results by default, or the limit given', () => {
    expect(searchIngredients('a')).toHaveLength(8)
    expect(searchIngredients('a', [], 3)).toHaveLength(3)
  })

  it('returns nothing when no ingredient matches', () => {
    expect(searchIngredients('zzz')).toEqual([])
  })

  it('can find every ingredient in the master list by its full name', () => {
    for (const name of ingredientList) {
      expect(searchIngredients(name, [], Infinity)).toContain(name)
    }
  })
})
