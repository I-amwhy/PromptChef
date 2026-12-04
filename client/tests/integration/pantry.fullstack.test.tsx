// Full-stack integration test: the real Pantry screen talking to the real API server (../server),
// started as its own process with a throwaway database. No browser needed: the screen renders in jsdom,
// and fetch is pointed at the server the way Vite's dev proxy would forward /api requests.
import { spawn } from 'node:child_process'
import type { ChildProcess } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import PantryPage from '../../src/pages/PantryPage'

const serverDir = path.resolve(__dirname, '../../../server')
const tempDir = mkdtempSync(path.join(tmpdir(), 'promptchef-fullstack-'))
const dbPath = path.join(tempDir, 'db.json')
const nodeFetch = globalThis.fetch

let server: ChildProcess
let baseUrl: string

function freePort() {
  return new Promise<number>((resolve, reject) => {
    const probe = createServer()
    probe.once('error', reject)
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address() as { port: number }
      probe.close(() => resolve(port))
    })
  })
}

beforeAll(async () => {
  const port = await freePort()
  baseUrl = `http://127.0.0.1:${port}`
  server = spawn(process.execPath, ['index.ts'], {
    cwd: serverDir,
    env: { ...process.env, PORT: String(port), DB_PATH: dbPath },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let output = ''
  await new Promise<void>((resolve, reject) => {
    server.stdout!.on('data', (chunk) => {
      output += chunk
      if (output.includes('listening')) resolve()
    })
    server.stderr!.on('data', (chunk) => (output += chunk))
    server.once('exit', (code) => reject(new Error(`API server exited (${code}):\n${output}`)))
  })
})

afterAll(() => {
  server?.kill()
  rmSync(tempDir, { recursive: true, force: true })
})

beforeEach(async () => {
  // Send the app's relative /api requests to the real server.
  vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) => nodeFetch(new URL(String(input), baseUrl), init))
  // Start each test with an empty pantry, cleared through the API itself.
  const { pantry } = (await (await nodeFetch(`${baseUrl}/api/pantry`)).json()) as { pantry: string[] }
  for (const name of pantry) await nodeFetch(`${baseUrl}/api/pantry/${encodeURIComponent(name)}`, { method: 'DELETE' })
})

const pantryItems = () =>
  within(screen.getByRole('list'))
    .getAllByRole('listitem')
    .map((item) => item.textContent)
const savedPantry = () => (JSON.parse(readFileSync(dbPath, 'utf8')) as { pantry: string[] }).pantry

describe('Pantry screen with the real API server', () => {
  it('adds and removes ingredients, and the changes are saved to the database file', async () => {
    const user = userEvent.setup()
    render(<PantryPage />)
    expect(await screen.findByText('Your pantry is empty. Press + to add ingredients.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Add ingredient' }))
    await user.type(screen.getByRole('combobox'), 'eggs{Enter}')
    await waitFor(() => expect(pantryItems()).toEqual(['Eggs']))
    await user.type(screen.getByRole('combobox'), 'olive oil{Enter}')
    await waitFor(() => expect(pantryItems()).toEqual(['Eggs', 'Olive oil']))
    expect(savedPantry()).toEqual(['Eggs', 'Olive oil'])

    await user.click(screen.getByRole('button', { name: 'Remove Olive oil' }))
    await waitFor(() => expect(pantryItems()).toEqual(['Eggs']))
    expect(savedPantry()).toEqual(['Eggs'])
  })

  it('shows what was saved earlier when the screen opens again', async () => {
    await nodeFetch(`${baseUrl}/api/pantry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Rice' }),
    })
    render(<PantryPage />)
    await waitFor(() => expect(pantryItems()).toEqual(['Rice']))
  })
})
