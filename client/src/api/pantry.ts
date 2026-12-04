import { useSavedList } from './savedList'

// The ingredients in your pantry, saved on the server: GET/POST /api/pantry, DELETE /api/pantry/:name.
export function usePantry() {
  return useSavedList({ path: '/api/pantry', listKey: 'pantry', itemKey: 'name' })
}
