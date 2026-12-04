// Loads every recipe in ./recipes/<folder>/ (data.json + img.png) at build time.
// A recipe's id is its folder name, e.g. "beef_tacos".

// Each step has its own time (in minutes); a recipe's total time is worked out from them (see totalTime).
type RecipeData = {
  name: string
  cuisine: string
  description: string
  instructions: { text: string; timeRequired: number }[]
  ingredientList: { Ingredient: string; amount: string }[]
}

// image is the photo's URL; recipes made in the app without a photo have ''.
export type Recipe = RecipeData & { id: string; image: string }

const dataFiles = import.meta.glob<RecipeData>('./recipes/*/data.json', { eager: true, import: 'default' })
const imageFiles = import.meta.glob<string>('./recipes/*/img.png', { eager: true, import: 'default', query: '?url' })

export const recipes: Recipe[] = Object.entries(dataFiles)
  .map(([file, data]) => {
    const folder = file.split('/')[2]
    return { ...data, id: folder, image: imageFiles[`./recipes/${folder}/img.png`] }
  })
  .sort((a, b) => a.name.localeCompare(b.name))

// The recipe's total time in minutes: its steps' times added up.
export function totalTime(recipe: Pick<Recipe, 'instructions'>) {
  return recipe.instructions.reduce((total, step) => total + step.timeRequired, 0)
}

// e.g. "Italian · 20 min", leaving out the cuisine when there isn't one.
export function recipeMeta(recipe: Recipe) {
  return [recipe.cuisine, `${totalTime(recipe)} min`].filter(Boolean).join(' · ')
}

export function getRecipe(id: string): Recipe | undefined {
  return recipes.find((recipe) => recipe.id === id)
}

// Picks between min and max distinct items in random order.
export function pickRandom<T>(items: T[], min: number, max: number, random = Math.random): T[] {
  const shuffled = [...items]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  const count = min + Math.floor(random() * (max - min + 1))
  return shuffled.slice(0, count)
}

// Chosen once when the app loads, so the home page keeps the same picks until the next visit.
export const featuredRecipes = pickRandom(recipes, 3, 5)
