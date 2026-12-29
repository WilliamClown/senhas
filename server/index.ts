import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { createApp } from './app.ts'
import { openDatabase } from './db.ts'

const port = Number(process.env.PORT ?? 8788)
const host = process.env.HOST ?? '127.0.0.1'
const dataFile = resolve(process.env.COFRE_DB ?? 'data/cofre.sqlite')
const staticDir = process.env.COFRE_STATIC ? resolve(process.env.COFRE_STATIC) : resolve('dist')
const cookieSecure = process.env.COFRE_COOKIE_SECURE === '1'
const setupToken = process.env.COFRE_SETUP_TOKEN?.trim() || undefined

const db = openDatabase(dataFile)
const server = createServer(createApp({ db, staticDir, cookieSecure, setupToken }))

server.listen(port, host, () => {
  process.stdout.write(`Cofre em http://${host}:${port}\n`)
})
