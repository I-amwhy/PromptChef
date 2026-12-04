// The PromptChef API as an Express app, without starting it. index.ts listens on a port;
// the tests start it on a random port instead.
import express from 'express'
import type { ErrorRequestHandler } from 'express'
import { HttpError } from './httpError.ts'
import { bookmarksRouter } from './routes/bookmarks.ts'
import { imagesRouter } from './routes/images.ts'
import { pantryRouter } from './routes/pantry.ts'
import { recipesRouter } from './routes/recipes.ts'

export const app = express()

app.use(express.json())
app.use('/api/pantry', pantryRouter)
app.use('/api/bookmarks', bookmarksRouter)
app.use('/api/recipes', recipesRouter)
app.use('/api/images', imagesRouter)
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' })
})

// Errors from any route (Express 5 catches async ones too) are sent back as { error: message }.
const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
  const status = typeof error?.status === 'number' ? error.status : 500
  if (status >= 500) console.error(error)
  const message = status < 500 || error instanceof HttpError ? error.message : 'Server error'
  res.status(status).json({ error: message })
}
app.use(handleError)
