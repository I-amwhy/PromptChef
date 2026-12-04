import { useEffect, useState } from 'react'

// A tiny router built on the browser's History API, so the app needs no routing package.

type HistoryState = { inApp: true } | null

function currentLocation() {
  return window.location.pathname + window.location.search
}

// With replace, the new page takes the current one's place in the history, so Back skips it.
export function navigate(to: string, { replace = false } = {}) {
  const state: HistoryState = { inApp: true }
  if (replace) window.history.replaceState(state, '', to)
  else window.history.pushState(state, '', to)
  window.dispatchEvent(new PopStateEvent('popstate'))
}

// Goes back within the app, or to `fallback` (the home page unless given) when the app was opened
// directly on this page.
export function goBack(fallback = '/') {
  if ((window.history.state as HistoryState)?.inApp) {
    window.history.back()
  } else {
    window.history.replaceState(null, '', fallback)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }
}

export function useLocation() {
  const [location, setLocation] = useState(currentLocation)

  useEffect(() => {
    const onPopState = () => setLocation(currentLocation())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const url = new URL(location, window.location.origin)
  return { pathname: url.pathname, searchParams: url.searchParams }
}
