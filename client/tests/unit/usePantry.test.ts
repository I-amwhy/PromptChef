import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { usePantry } from '../../src/api/pantry'
import { fakeApi } from '../helpers'

async function renderPantry() {
  const hook = renderHook(() => usePantry())
  await waitFor(() => expect(hook.result.current.status).not.toBe('loading'))
  return hook.result
}

describe('usePantry', () => {
  it('starts out loading, then shows the saved pantry', async () => {
    fakeApi(['Eggs', 'Milk'])
    const { result } = renderHook(() => usePantry())
    expect(result.current).toMatchObject({ status: 'loading', items: [] })
    await waitFor(() => expect(result.current).toMatchObject({ status: 'ready', items: ['Eggs', 'Milk'] }))
  })

  it('adds an ingredient with a POST and shows the saved result', async () => {
    const api = fakeApi(['Eggs'])
    const result = await renderPantry()
    act(() => result.current.add('Milk'))
    await waitFor(() => expect(result.current.items).toEqual(['Eggs', 'Milk']))
    expect(api.requests.at(-1)).toEqual({ method: 'POST', path: '/api/pantry', body: { name: 'Milk' } })
  })

  it('removes an ingredient with a DELETE, encoding the name in the URL', async () => {
    const api = fakeApi(['Olive oil', 'Salt & pepper'])
    const result = await renderPantry()
    act(() => result.current.remove('Salt & pepper'))
    await waitFor(() => expect(result.current.items).toEqual(['Olive oil']))
    expect(api.requests.at(-1)).toMatchObject({ method: 'DELETE', path: '/api/pantry/Salt%20%26%20pepper' })
  })

  it.each([502, 503, 504])('explains that the API server is not running on a %i', async (status) => {
    fakeApi().failWith(status)
    const result = await renderPantry()
    expect(result.current).toMatchObject({
      status: 'error',
      message: 'the API server is not running (start the app with `npm run dev`)',
    })
  })

  it("shows the server's error message", async () => {
    fakeApi().failWith(500, 'server/db.json is not valid JSON')
    const result = await renderPantry()
    expect(result.current).toMatchObject({ status: 'error', message: 'server/db.json is not valid JSON' })
  })

  it('falls back to the status code when the server gives no message', async () => {
    fakeApi().failWith(418)
    const result = await renderPantry()
    expect(result.current).toMatchObject({ status: 'error', message: 'Request failed (418)' })
  })

  it('keeps showing the last items when a save fails', async () => {
    const api = fakeApi(['Eggs'])
    const result = await renderPantry()
    api.failWith(400, 'Ingredient name must be 1–100 characters')
    act(() => result.current.add(''))
    await waitFor(() => expect(result.current.status).toBe('error'))
    expect(result.current.items).toEqual(['Eggs'])
  })

  it('reload fetches the pantry again', async () => {
    const api = fakeApi()
    api.failWith(503)
    const result = await renderPantry()
    expect(result.current.status).toBe('error')

    api.recover()
    api.items = ['Rice']
    act(() => result.current.reload())
    await waitFor(() => expect(result.current).toMatchObject({ status: 'ready', items: ['Rice'] }))
  })
})
