import { useSavedList } from './savedList'

// The ids of your bookmarked recipes, saved on the server: GET/POST /api/bookmarks, DELETE /api/bookmarks/:id.
export function useBookmarks() {
  return useSavedList({ path: '/api/bookmarks', listKey: 'bookmarks', itemKey: 'id' })
}
