import { createServer } from 'node:http'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { createApp } from './app.ts'
import { openDatabase } from './db.ts'

const servers: Array<ReturnType<typeof createServer>> = []

afterEach(async () => {
  await Promise.all(
    servers.splice(0).map(
      (server) =>
        new Promise<void>((resolve, reject) => {
          server.close((error) => (error ? reject(error) : resolve()))
        }),
    ),
  )
})

async function startApp() {
  const dir = mkdtempSync(join(tmpdir(), 'cofre-'))
  const db = openDatabase(join(dir, 'cofre.sqlite'))
  const server = createServer(createApp({ db }))
  servers.push(server)
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve())
  })
  const address = server.address()
  if (!address || typeof address === 'string') {
    throw new Error('porta indisponível')
  }
  return `http://127.0.0.1:${address.port}`
}

function cookieFrom(response: Response): string {
  const header = response.headers.get('set-cookie') ?? ''
  return header.split(';')[0] ?? ''
}

describe('API do cofre', () => {
  it('cria o cofre, grava item cifrado e impede segundo setup', async () => {
    const base = await startApp()
    const salt = Buffer.alloc(16, 7).toString('base64')
    const authKey = Buffer.alloc(32, 9).toString('base64')

    const setup = await fetch(`${base}/api/vault/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ salt, authKey }),
    })
    expect(setup.status).toBe(201)
    const cookie = cookieFrom(setup)

    const again = await fetch(`${base}/api/vault/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ salt, authKey }),
    })
    expect(again.status).toBe(409)

    const id = '2f1c0a6e-7b44-4d1a-9c3e-1a2b3c4d5e6f'
    const saved = await fetch(`${base}/api/items/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ iv: Buffer.alloc(12, 1).toString('base64'), ciphertext: Buffer.from('abc').toString('base64') }),
    })
    expect(saved.status).toBe(200)

    const listed = await fetch(`${base}/api/items`, { headers: { Cookie: cookie } })
    const payload = (await listed.json()) as { items: Array<{ id: string }> }
    expect(payload.items).toHaveLength(1)
    expect(payload.items[0]?.id).toBe(id)
  })

  it('recusa desbloqueio com verificador errado', async () => {
    const base = await startApp()
    const salt = Buffer.alloc(16, 3).toString('base64')
    const authKey = Buffer.alloc(32, 4).toString('base64')
    await fetch(`${base}/api/vault/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ salt, authKey }),
    })

    const unlock = await fetch(`${base}/api/vault/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ authKey: Buffer.alloc(32, 5).toString('base64') }),
    })
    expect(unlock.status).toBe(401)
  })

  it('não lista itens sem sessão', async () => {
    const base = await startApp()
    const listed = await fetch(`${base}/api/items`)
    expect(listed.status).toBe(401)
  })

  it('recusa criar o cofre sem o código de criação', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cofre-'))
    const db = openDatabase(join(dir, 'cofre.sqlite'))
    const server = createServer(createApp({ db, setupToken: 'codigo-de-criacao' }))
    servers.push(server)
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve())
    })
    const address = server.address()
    if (!address || typeof address === 'string') {
      throw new Error('porta indisponível')
    }
    const base = `http://127.0.0.1:${address.port}`
    const salt = Buffer.alloc(16, 7).toString('base64')
    const authKey = Buffer.alloc(32, 9).toString('base64')

    const denied = await fetch(`${base}/api/vault/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ salt, authKey, setupToken: 'errado' }),
    })
    expect(denied.status).toBe(403)

    const allowed = await fetch(`${base}/api/vault/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ salt, authKey, setupToken: 'codigo-de-criacao' }),
    })
    expect(allowed.status).toBe(201)
  })
})
