// PromptChef API (Express). Data lives in server/db.json; see db.ts.
import { app } from './app.ts'
import { DB_PATH } from './db.ts'

const PORT = Number(process.env.PORT ?? 3001)

app.listen(PORT, () => {
  console.log(`PromptChef API listening on http://localhost:${PORT} (data in ${DB_PATH})`)
})
