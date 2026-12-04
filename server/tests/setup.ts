// Runs before each test file (and before it imports db.ts), so every file gets its own throwaway database
// and uploads folder.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll } from 'vitest'

const dir = mkdtempSync(path.join(tmpdir(), 'promptchef-test-'))
process.env.DB_PATH = path.join(dir, 'db.json')
process.env.UPLOADS_DIR = path.join(dir, 'uploads')

afterAll(() => rmSync(dir, { recursive: true, force: true }))
