import { useCallback, useEffect, useState } from 'react'
import { apiRequest } from './request'

// A list of strings saved on the API server in ../server, such as the pantry or the bookmarks.
// Every endpoint for it answers with the whole list under one key, e.g. { pantry: [...] }.
type SavedListApi = {
  path: string // e.g. '/api/pantry'
  listKey: string // the key the list comes back under, e.g. 'pantry'
  itemKey: string // the key a new item is posted under, e.g. 'name'
}

async function request(listKey: string, path: string, init?: RequestInit): Promise<string[]> {
  const data = await apiRequest<Record<string, unknown>>(path, init)
  const list = data[listKey]
  if (!Array.isArray(list)) throw new Error('Request failed (unexpected answer from the server)')
  return list as string[]
}

type SavedListState =
  | { status: 'loading' | 'ready'; items: string[] }
  | { status: 'error'; items: string[]; message: string }

// Loads the list when a screen opens; add/remove save to the server and show the saved result.
export function useSavedList({ path, listKey, itemKey }: SavedListApi) {
  const [state, setState] = useState<SavedListState>({ status: 'loading', items: [] })

  const run = useCallback((save: () => Promise<string[]>) => {
    save().then(
      (items) => setState({ status: 'ready', items }),
      (error: Error) => setState((previous) => ({ status: 'error', items: previous.items, message: error.message })),
    )
  }, [])

  const load = useCallback(() => run(() => request(listKey, path)), [run, listKey, path])

  useEffect(load, [load])

  return {
    ...state,
    add: (item: string) =>
      run(() => request(listKey, path, { method: 'POST', body: JSON.stringify({ [itemKey]: item }) })),
    remove: (item: string) => run(() => request(listKey, `${path}/${encodeURIComponent(item)}`, { method: 'DELETE' })),
    reload: load,
  }
}
