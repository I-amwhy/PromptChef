import { vi } from 'vitest'
import type { Recipe } from '../src/data/recipes'

type FakeRequest = { method: string; path: string; body?: unknown }

// Replaces fetch with an in-memory stand-in for the API in ../server, following the same rules:
// - Pantry: names are trimmed, duplicates are ignored regardless of case; answers { pantry: [...] }.
// - Bookmarks: recipe ids matched exactly; answers { bookmarks: [...] }.
// - Recipes: POST gives the recipe an id; answers 201 { recipe }.
//   PUT replaces one, keeping its id; answers { recipe }. DELETE also drops any bookmark of it;
//   answers { recipes: [...] }.
// - Photos: POST /api/images answers 201 { url } (and the photo is kept in `uploads`).
// Call failWith(status, error) to make the next requests fail instead.
export function fakeApi(initial: string[] = [], bookmarks: string[] = [], recipes: Recipe[] = []) {
  const api = {
    items: [...initial],
    bookmarks: [...bookmarks],
    recipes: [...recipes],
    uploads: [] as Blob[],
    requests: [] as FakeRequest[],
    failure: null as { status: number; error?: string } | null,
    failWith(status: number, error?: string) {
      api.failure = { status, error }
    },
    recover() {
      api.failure = null
    },
  }

  const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()
  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = String(input)
    const method = init?.method ?? 'GET'
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined
    api.requests.push({ method, path, body })

    if (api.failure) return json(api.failure.status, api.failure.error ? { error: api.failure.error } : {})

    if (method === 'POST' && path === '/api/images') {
      api.uploads.push(init?.body as Blob)
      return json(201, { url: `/api/images/photo-${api.uploads.length}.jpg` })
    }

    if (path === '/api/recipes' || path.startsWith('/api/recipes/')) {
      if (method === 'POST' && path === '/api/recipes') {
        const recipe: Recipe = { ...(body as Omit<Recipe, 'id'>), id: `my_recipe_${api.recipes.length + 1}` }
        api.recipes.push(recipe)
        return json(201, { recipe })
      }
      if (method === 'PUT' && path !== '/api/recipes') {
        const id = decodeURIComponent(path.slice('/api/recipes/'.length))
        const index = api.recipes.findIndex((recipe) => recipe.id === id)
        if (index === -1) return json(404, { error: 'That recipe does not exist' })
        const recipe: Recipe = { ...(body as Omit<Recipe, 'id'>), id }
        api.recipes[index] = recipe
        return json(200, { recipe })
      }
      if (method === 'DELETE' && path !== '/api/recipes') {
        const id = decodeURIComponent(path.slice('/api/recipes/'.length))
        if (!api.recipes.some((recipe) => recipe.id === id)) return json(404, { error: 'That recipe does not exist' })
        api.recipes = api.recipes.filter((recipe) => recipe.id !== id)
        api.bookmarks = api.bookmarks.filter((item) => item !== id)
      } else if (method !== 'GET' || path !== '/api/recipes') {
        return json(404, { error: 'Not found' })
      }
      return json(200, { recipes: api.recipes })
    }

    if (path === '/api/bookmarks' || path.startsWith('/api/bookmarks/')) {
      if (method === 'POST' && path === '/api/bookmarks') {
        const id = String(body?.id ?? '').trim()
        if (!api.bookmarks.includes(id)) api.bookmarks.push(id)
      } else if (method === 'DELETE' && path !== '/api/bookmarks') {
        const id = decodeURIComponent(path.slice('/api/bookmarks/'.length))
        api.bookmarks = api.bookmarks.filter((item) => item !== id)
      } else if (method !== 'GET' || path !== '/api/bookmarks') {
        return json(404, { error: 'Not found' })
      }
      return json(200, { bookmarks: api.bookmarks })
    }

    if (method === 'POST' && path === '/api/pantry') {
      const name = String(body?.name ?? '').trim()
      if (!api.items.some((item) => sameName(item, name))) api.items.push(name)
    } else if (method === 'DELETE' && path.startsWith('/api/pantry/')) {
      const name = decodeURIComponent(path.slice('/api/pantry/'.length))
      api.items = api.items.filter((item) => !sameName(item, name))
    } else if (!(method === 'GET' && path === '/api/pantry')) {
      return json(404, { error: 'Not found' })
    }
    return json(200, { pantry: api.items })
  })

  vi.stubGlobal('fetch', fetchMock)
  return api
}

// Puts the app at this URL, as if the user had opened it directly.
export function openAt(url: string) {
  window.history.replaceState(null, '', url)
}

export const currentUrl = () => window.location.pathname + window.location.search
