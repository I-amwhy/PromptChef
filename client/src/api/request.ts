// Calls the API server in ../server and returns its JSON answer.
// Throws an Error whose message can be shown to the user when the call fails.
export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: init?.headers ?? (typeof init?.body === 'string' ? { 'Content-Type': 'application/json' } : undefined),
  })
  // In dev, Vite's proxy answers 502–504 when the API server isn't running.
  if (response.status >= 502 && response.status <= 504) {
    throw new Error('the API server is not running (start the app with `npm run dev`)')
  }
  const data = (await response.json().catch(() => null)) as (T & { error?: unknown }) | null
  if (!response.ok || data === null) {
    throw new Error(typeof data?.error === 'string' ? data.error : `Request failed (${response.status})`)
  }
  return data
}
