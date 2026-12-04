// The master list lives in ingredients.json so it can be edited without touching code.
// It's a placeholder until the real list comes from the backend; order in the file doesn't matter.
import ingredientList from './ingredients.json'

const ingredients: string[] = [...ingredientList].sort((a, b) => a.localeCompare(b))

// Matches whose name starts with the query come first, then names with a word that starts with it,
// then names that merely contain it.
export function searchIngredients(query: string, exclude: string[] = [], limit = 8): string[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return []

  const excluded = new Set(exclude)
  const startsWith: string[] = []
  const wordStartsWith: string[] = []
  const contains: string[] = []

  for (const name of ingredients) {
    if (excluded.has(name)) continue
    const lower = name.toLowerCase()
    if (lower.startsWith(needle)) startsWith.push(name)
    else if (lower.includes(` ${needle}`) || lower.includes(`-${needle}`)) wordStartsWith.push(name)
    else if (lower.includes(needle)) contains.push(name)
  }

  return [...startsWith, ...wordStartsWith, ...contains].slice(0, limit)
}
