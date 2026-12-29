import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

export type VaultRow = {
  salt: string
  auth_hash: string
  created_at: string
}

export type ItemRow = {
  id: string
  iv: string
  ciphertext: string
  updated_at: string
}

export type SessionRow = {
  token_hash: string
  expires_at: string
}

export function openDatabase(filePath: string): DatabaseSync {
  mkdirSync(dirname(filePath), { recursive: true })
  const db = new DatabaseSync(filePath)
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS vault (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      salt TEXT NOT NULL,
      auth_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS items (
      id TEXT PRIMARY KEY,
      iv TEXT NOT NULL,
      ciphertext TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      expires_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_items_updated_at ON items(updated_at DESC);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
  `)
  return db
}

export function getVault(db: DatabaseSync): VaultRow | undefined {
  return db.prepare('SELECT salt, auth_hash, created_at FROM vault WHERE id = 1').get() as
    | VaultRow
    | undefined
}

export function insertVault(db: DatabaseSync, salt: string, authHash: string, createdAt: string): void {
  db.prepare('INSERT INTO vault (id, salt, auth_hash, created_at) VALUES (1, ?, ?, ?)').run(
    salt,
    authHash,
    createdAt,
  )
}

export function listItems(db: DatabaseSync): ItemRow[] {
  return db
    .prepare('SELECT id, iv, ciphertext, updated_at FROM items ORDER BY updated_at DESC')
    .all() as ItemRow[]
}

export function upsertItem(
  db: DatabaseSync,
  id: string,
  iv: string,
  ciphertext: string,
  updatedAt: string,
): void {
  db.prepare(
    `INSERT INTO items (id, iv, ciphertext, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET iv = excluded.iv, ciphertext = excluded.ciphertext, updated_at = excluded.updated_at`,
  ).run(id, iv, ciphertext, updatedAt)
}

export function deleteItem(db: DatabaseSync, id: string): boolean {
  const result = db.prepare('DELETE FROM items WHERE id = ?').run(id)
  return Number(result.changes) > 0
}

export function insertSession(db: DatabaseSync, tokenHash: string, expiresAt: string): void {
  db.prepare('INSERT INTO sessions (token_hash, expires_at) VALUES (?, ?)').run(tokenHash, expiresAt)
}

export function getSession(db: DatabaseSync, tokenHash: string): SessionRow | undefined {
  return db
    .prepare('SELECT token_hash, expires_at FROM sessions WHERE token_hash = ?')
    .get(tokenHash) as SessionRow | undefined
}

export function deleteSession(db: DatabaseSync, tokenHash: string): void {
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash)
}

export function deleteExpiredSessions(db: DatabaseSync, nowIso: string): void {
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(nowIso)
}
