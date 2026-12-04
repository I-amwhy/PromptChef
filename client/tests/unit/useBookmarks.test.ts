import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useBookmarks } from '../../src/api/bookmarks'
import { fakeApi } from '../helpers'

async function renderBookmarks() {
  const hook = renderHook(() => useBookmarks())
  await waitFor(() => expect(hook.result.current.status).not.toBe('loading'))
  return hook.result
}

describe('useBookmarks', () => {
  it('starts out loading, then shows the saved bookmarks', async () => {
    fakeApi([], ['beef_tacos', 'pad_thai'])
    const { result } = renderHook(() => useBookmarks())
    expect(result.current).toMatchObject({ status: 'loading', items: [] })
    await waitFor(() => expect(result.current).toMatchObject({ status: 'ready', items: ['beef_tacos', 'pad_thai'] }))
  })

  it('bookmarks a recipe with a POST of its id', async () => {
    const api = fakeApi([], ['beef_tacos'])
    const result = await renderBookmarks()
    act(() => result.current.add('shakshuka'))
    await waitFor(() => expect(result.current.items).toEqual(['beef_tacos', 'shakshuka']))
    expect(api.requests.at(-1)).toEqual({ method: 'POST', path: '/api/bookmarks', body: { id: 'shakshuka' } })
  })

  it('removes a bookmark with a DELETE', async () => {
    const api = fakeApi([], ['beef_tacos', 'pad_thai'])
    const result = await renderBookmarks()
    act(() => result.current.remove('beef_tacos'))
    await waitFor(() => expect(result.current.items).toEqual(['pad_thai']))
    expect(api.requests.at(-1)).toMatchObject({ method: 'DELETE', path: '/api/bookmarks/beef_tacos' })
  })

  it("shows the server's error message and keeps the last bookmarks", async () => {
    const api = fakeApi([], ['beef_tacos'])
    const result = await renderBookmarks()
    api.failWith(500, 'server/db.json is not valid JSON')
    act(() => result.current.add('pad_thai'))
    await waitFor(() =>
      expect(result.current).toMatchObject({
        status: 'error',
        items: ['beef_tacos'],
        message: 'server/db.json is not valid JSON',
      }),
    )
  })
})
