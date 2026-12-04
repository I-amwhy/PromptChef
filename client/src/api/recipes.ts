import { useCallback, useEffect, useState } from 'react'
import { recipes as builtInRecipes } from '../data/recipes'
import type { Recipe } from '../data/recipes'
import { apiRequest } from './request'

// Recipes made in the app, saved on the server:
// GET/POST /api/recipes, PUT/DELETE /api/recipes/:id, and POST /api/images for their photos.

// What the create page sends. The server gives it an id.
export type RecipeDraft = Omit<Recipe, 'id'>

export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024

// Uploads a photo and returns the URL it's served at.
export async function uploadPhoto(file: File): Promise<string> {
  const { url } = await apiRequest<{ url: string }>('/api/images', {
    method: 'POST',
    headers: { 'Content-Type': file.type },
    body: file,
  })
  return url
}

export async function createRecipe(draft: RecipeDraft): Promise<Recipe> {
  const { recipe } = await apiRequest<{ recipe: Recipe }>('/api/recipes', {
    method: 'POST',
    body: JSON.stringify(draft),
  })
  return recipe
}

// Saves changes to one of your recipes, keeping its id.
export async function updateRecipe(id: string, draft: RecipeDraft): Promise<Recipe> {
  const { recipe } = await apiRequest<{ recipe: Recipe }>(`/api/recipes/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(draft),
  })
  return recipe
}

const byName = (a: Recipe, b: Recipe) => a.name.localeCompare(b.name)

type RecipesState =
  | { status: 'loading' | 'ready'; mine: Recipe[] }
  | { status: 'error'; mine: Recipe[]; message: string }

// The built-in recipes plus the ones made in the app, which load from the server when a screen opens.
export function useRecipes() {
  const [state, setState] = useState<RecipesState>({ status: 'loading', mine: [] })

  const run = useCallback((request: () => Promise<{ recipes: Recipe[] }>) => {
    request().then(
      ({ recipes }) => setState({ status: 'ready', mine: recipes }),
      (error: Error) => setState((previous) => ({ status: 'error', mine: previous.mine, message: error.message })),
    )
  }, [])

  const load = useCallback(() => run(() => apiRequest('/api/recipes')), [run])

  useEffect(load, [load])

  const all = [...builtInRecipes, ...state.mine].sort(byName)

  return {
    ...state,
    // Every recipe, built-in and made in the app, sorted by name.
    all,
    find: (id: string) => all.find((recipe) => recipe.id === id),
    // Deletes one of your recipes (and its photo and any bookmark of it).
    remove: (id: string) => run(() => apiRequest(`/api/recipes/${encodeURIComponent(id)}`, { method: 'DELETE' })),
    reload: load,
  }
}
