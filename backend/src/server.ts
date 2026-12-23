import { createApp } from './app.js'
import { env } from './config/env.js'

const app = createApp()
const server = app.listen(env.PORT, () => {
  console.info(`Expense Management API listening on http://localhost:${env.PORT}`)
})

server.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${env.PORT} is already in use.`)
  } else {
    console.error('The API server could not start.')
  }
  process.exitCode = 1
})
