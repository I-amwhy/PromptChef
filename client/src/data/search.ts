// Recipe search: the text query checks each recipe's name, description, time and cuisine,
// and every picked ingredient must be in the recipe (which may use other ingredients too).
import { totalTime } from './recipes'
import type { Recipe } from './recipes'

export type RecipeSearch = {
  query?: string
  ingredients?: string[]
}

const TIME_WORDS = new Set(['min', 'mins', 'minute', 'minutes'])

// A number ("30" or "30min") finds recipes that take that long or less;
// any other word must appear in the name, description or cuisine.
function matchesWord(recipe: Recipe, word: string) {
  const minutes = /^(\d+)(?:mins?|minutes?)?$/.exec(word)
  if (minutes) return totalTime(recipe) <= Number(minutes[1])
  return [recipe.name, recipe.description, recipe.cuisine].some((text) => text.toLowerCase().includes(word))
}

// Every word of the query has to match, so "spicy chicken" narrows rather than widens the results.
export function matchesQuery(recipe: Recipe, query: string) {
  const words = query
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word && !TIME_WORDS.has(word))
  return words.every((word) => matchesWord(recipe, word))
}

// True when the recipe uses every one of the given ingredients (ignoring case).
export function hasIngredients(recipe: Recipe, ingredients: string[]) {
  const used = new Set(recipe.ingredientList.map((item) => item.Ingredient.toLowerCase()))
  return ingredients.every((name) => used.has(name.toLowerCase()))
}

// Returns the matching recipes, in the order they came in.
export function searchRecipes(recipes: Recipe[], { query = '', ingredients = [] }: RecipeSearch) {
  return recipes.filter((recipe) => matchesQuery(recipe, query) && hasIngredients(recipe, ingredients))
}
