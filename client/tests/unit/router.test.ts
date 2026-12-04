import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { goBack, navigate, useLocation } from '../../src/lib/router'
import { currentUrl, openAt } from '../helpers'

describe('navigate', () => {
  it('changes the URL and tells listeners', () => {
    const listener = vi.fn()
    window.addEventListener('popstate', listener)
    navigate('/pantry')
    window.removeEventListener('popstate', listener)

    expect(currentUrl()).toBe('/pantry')
    expect(window.history.state).toEqual({ inApp: true })
    expect(listener).toHaveBeenCalledOnce()
  })
})

describe('goBack', () => {
  it('goes back in history after navigating within the app', () => {
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => {})
    navigate('/pantry')
    goBack()
    expect(back).toHaveBeenCalledOnce()
  })

  it('goes to the home page when the app was opened directly on this page', () => {
    const back = vi.spyOn(window.history, 'back')
    openAt('/recipe/3')
    goBack()
    expect(back).not.toHaveBeenCalled()
    expect(currentUrl()).toBe('/')
  })
})

describe('useLocation', () => {
  it('reads the current path and query', () => {
    openAt('/results?q=pasta&ingredient=Eggs&ingredient=Milk')
    const { result } = renderHook(() => useLocation())
    expect(result.current.pathname).toBe('/results')
    expect(result.current.searchParams.get('q')).toBe('pasta')
    expect(result.current.searchParams.getAll('ingredient')).toEqual(['Eggs', 'Milk'])
  })

  it('updates after navigate', () => {
    const { result } = renderHook(() => useLocation())
    expect(result.current.pathname).toBe('/')
    act(() => navigate('/my-recipes'))
    expect(result.current.pathname).toBe('/my-recipes')
  })

  it('stops listening after unmount', () => {
    const remove = vi.spyOn(window, 'removeEventListener')
    const { unmount } = renderHook(() => useLocation())
    unmount()
    expect(remove).toHaveBeenCalledWith('popstate', expect.any(Function))
  })
})
