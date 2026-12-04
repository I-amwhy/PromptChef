import { rm, writeFile } from 'node:fs/promises'
import type { AddressInfo } from 'node:net'
import { app } from '../app.ts'

export const dbPath = () => process.env.DB_PATH!

// Replaces the test database with this content (an object is saved as JSON), or deletes it.
export async function setDb(content: object | string | null) {
  if (content === null) await rm(dbPath(), { force: true })
  else await writeFile(dbPath(), typeof content === 'string' ? content : JSON.stringify(content))
}

// Starts the real Express app on a random free port.
export async function startServer() {
  const server = app.listen(0)
  await new Promise<void>((resolve) => server.once('listening', resolve))
  const { port } = server.address() as AddressInfo
  return {
    url: `http://127.0.0.1:${port}`,
    close: () => new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve()))),
  }
}
