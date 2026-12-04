// Runs before each test file.
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import { fakeApi } from './helpers'

// Every test starts with an empty fake API server (pantry, bookmarks, recipes), so components that load
// from it never hit the network. A test can call fakeApi(...) again to seed it.
beforeEach(() => {
  fakeApi()
})

afterEach(() => {
  cleanup()
  window.history.replaceState(null, '', '/')
})
