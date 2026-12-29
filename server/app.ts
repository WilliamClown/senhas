import { createReadStream, existsSync, statSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { extname, join, normalize, resolve, sep } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import {
  createSessionToken,
  decodeAuthKey,
  hashAuthKey,
  hashSessionToken,
  tokensMatch,
  verifyAuthKey,
} from './auth.ts'
import {
  deleteExpiredSessions,
  deleteItem,
  deleteSession,
  getSession,
  getVault,
  insertSession,
  insertVault,
  listItems,
  upsertItem,
} from './db.ts'
import { clientIp, parseCookies, readJson, sendJson } from './http.ts'
import { RateLimiter } from './rate-limit.ts'

const SESSION_COOKIE = 'cofre_session'
const SESSION_MS = 12 * 60 * 60 * 1000
const ITEM_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const BLOB = /^[A-Za-z0-9+/]+=*$/

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
}

export type AppOptions = {
  db: DatabaseSync
  staticDir?: string
  cookieSecure?: boolean
  setupToken?: string
}

export function createApp(options: AppOptions) {
  const unlockLimiter = new RateLimiter(8, 15 * 60 * 1000)

  return async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    try {
      const url = new URL(req.url ?? '/', 'http://cofre.local')
      if (url.pathname.startsWith('/api/')) {
        await handleApi(req, res, url, options, unlockLimiter)
        return
      }
      serveStatic(req, res, url.pathname, options.staticDir)
    } catch (error) {
      if (error instanceof Error && error.message === 'payload_too_large') {
        sendJson(res, 413, { error: 'O pedido é grande demais.' })
        return
      }
      sendJson(res, 400, { error: 'Não foi possível ler o pedido.' })
    }
  }
}

async function handleApi(
  req: IncomingMessage,
  res: ServerResponse,
  url: URL,
  options: AppOptions,
  unlockLimiter: RateLimiter,
): Promise<void> {
  const { db } = options
  deleteExpiredSessions(db, new Date().toISOString())

  if (req.method === 'GET' && url.pathname === '/api/vault') {
    const vault = getVault(db)
    sendJson(res, 200, {
      initialized: Boolean(vault),
      salt: vault?.salt ?? null,
      setupProtected: Boolean(options.setupToken),
    })
    return
  }

  if (req.method === 'POST' && url.pathname === '/api/vault/setup') {
    const ip = clientIp(req)
    if (unlockLimiter.tooMany(`setup:${ip}`)) {
      sendJson(res, 429, { error: 'Muitas tentativas. Espere alguns minutos e tente de novo.' })
      return
    }
    if (getVault(db)) {
      sendJson(res, 409, { error: 'O cofre já foi criado. Desbloqueie com a senha mestra.' })
      return
    }
    const body = asRecord(await readJson(req))
    if (options.setupToken) {
      const given = typeof body?.setupToken === 'string' ? body.setupToken : ''
      if (!tokensMatch(given, options.setupToken)) {
        sendJson(res, 403, { error: 'O código de criação do cofre está incorreto.' })
        return
      }
    }
    const salt = typeof body?.salt === 'string' ? body.salt : ''
    const authKey = decodeAuthKey(body?.authKey)
    if (!salt || salt.length < 16 || salt.length > 64 || !authKey) {
      sendJson(res, 400, { error: 'Não foi possível criar o cofre com esses dados.' })
      return
    }
    insertVault(db, salt, hashAuthKey(authKey), new Date().toISOString())
    issueSession(res, db, options.cookieSecure === true)
    sendJson(res, 201, { ok: true })
    return
  }

  if (req.method === 'POST' && url.pathname === '/api/vault/unlock') {
    const ip = clientIp(req)
    if (unlockLimiter.tooMany(ip)) {
      sendJson(res, 429, { error: 'Muitas tentativas. Espere alguns minutos e tente de novo.' })
      return
    }
    const vault = getVault(db)
    if (!vault) {
      sendJson(res, 409, { error: 'Crie o cofre antes de desbloquear.' })
      return
    }
    const body = asRecord(await readJson(req))
    const authKey = decodeAuthKey(body?.authKey)
    if (!authKey || !verifyAuthKey(authKey, vault.auth_hash)) {
      sendJson(res, 401, { error: 'Senha mestra incorreta.' })
      return
    }
    issueSession(res, db, options.cookieSecure === true)
    sendJson(res, 200, { ok: true })
    return
  }

  if (req.method === 'POST' && url.pathname === '/api/vault/lock') {
    const token = sessionToken(req)
    if (token) deleteSession(db, hashSessionToken(token))
    clearSession(res, options.cookieSecure === true)
    sendJson(res, 200, { ok: true })
    return
  }

  if (!requireSession(req, res, db)) return

  if (req.method === 'GET' && url.pathname === '/api/items') {
    sendJson(res, 200, {
      items: listItems(db).map((row) => ({
        id: row.id,
        iv: row.iv,
        ciphertext: row.ciphertext,
        updatedAt: row.updated_at,
      })),
    })
    return
  }

  if (req.method === 'PUT' && url.pathname.startsWith('/api/items/')) {
    const id = decodeURIComponent(url.pathname.slice('/api/items/'.length))
    if (!ITEM_ID.test(id)) {
      sendJson(res, 400, { error: 'Identificador de item inválido.' })
      return
    }
    const body = asRecord(await readJson(req))
    const iv = typeof body?.iv === 'string' ? body.iv : ''
    const ciphertext = typeof body?.ciphertext === 'string' ? body.ciphertext : ''
    if (!BLOB.test(iv) || !BLOB.test(ciphertext) || iv.length > 64 || ciphertext.length > 20_000) {
      sendJson(res, 400, { error: 'O item cifrado está incompleto.' })
      return
    }
    upsertItem(db, id, iv, ciphertext, new Date().toISOString())
    sendJson(res, 200, { ok: true })
    return
  }

  if (req.method === 'DELETE' && url.pathname.startsWith('/api/items/')) {
    const id = decodeURIComponent(url.pathname.slice('/api/items/'.length))
    if (!ITEM_ID.test(id)) {
      sendJson(res, 400, { error: 'Identificador de item inválido.' })
      return
    }
    if (!deleteItem(db, id)) {
      sendJson(res, 404, { error: 'Este item não está mais no cofre.' })
      return
    }
    sendJson(res, 200, { ok: true })
    return
  }

  sendJson(res, 404, { error: 'Rota não encontrada.' })
}

function requireSession(req: IncomingMessage, res: ServerResponse, db: DatabaseSync): boolean {
  const token = sessionToken(req)
  if (!token) {
    sendJson(res, 401, { error: 'Desbloqueie o cofre para continuar.' })
    return false
  }
  const session = getSession(db, hashSessionToken(token))
  if (!session || session.expires_at <= new Date().toISOString()) {
    sendJson(res, 401, { error: 'A sessão expirou. Desbloqueie o cofre de novo.' })
    return false
  }
  return true
}

function sessionToken(req: IncomingMessage): string | null {
  return parseCookies(req.headers.cookie)[SESSION_COOKIE] ?? null
}

function issueSession(res: ServerResponse, db: DatabaseSync, secure: boolean): void {
  const token = createSessionToken()
  const expires = new Date(Date.now() + SESSION_MS)
  insertSession(db, hashSessionToken(token), expires.toISOString())
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${Math.floor(SESSION_MS / 1000)}`,
  ]
  if (secure) parts.push('Secure')
  res.setHeader('Set-Cookie', parts.join('; '))
}

function clearSession(res: ServerResponse, secure: boolean): void {
  const parts = [`${SESSION_COOKIE}=`, 'Path=/', 'HttpOnly', 'SameSite=Strict', 'Max-Age=0']
  if (secure) parts.push('Secure')
  res.setHeader('Set-Cookie', parts.join('; '))
}

function serveStatic(
  req: IncomingMessage,
  res: ServerResponse,
  pathname: string,
  staticDir?: string,
): void {
  if (!staticDir || (req.method !== 'GET' && req.method !== 'HEAD')) {
    sendJson(res, 404, { error: 'Rota não encontrada.' })
    return
  }

  const root = resolve(staticDir)
  const requested = pathname === '/' ? '/index.html' : pathname
  const candidate = resolve(root, `.${normalize(requested)}`)
  const safePrefix = root.endsWith(sep) ? root : `${root}${sep}`
  const filePath =
    candidate === root || candidate.startsWith(safePrefix)
      ? candidate
      : join(root, 'index.html')

  const finalPath = existsSync(filePath) && statSync(filePath).isFile() ? filePath : join(root, 'index.html')
  if (!existsSync(finalPath)) {
    sendJson(res, 404, { error: 'Arquivo não encontrado.' })
    return
  }

  res.writeHead(200, {
    'Content-Type': MIME[extname(finalPath)] ?? 'application/octet-stream',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'X-Frame-Options': 'DENY',
    'Content-Security-Policy':
      "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  })
  if (req.method === 'HEAD') {
    res.end()
    return
  }
  createReadStream(finalPath).pipe(res)
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object') return null
  return value as Record<string, unknown>
}
