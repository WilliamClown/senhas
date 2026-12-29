import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto'

const SCRYPT_N = 16384
const SCRYPT_R = 8
const SCRYPT_P = 1
const KEY_LEN = 32

export function hashAuthKey(authKey: Buffer): string {
  const salt = randomBytes(16)
  const hash = scryptSync(authKey, salt, KEY_LEN, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P })
  return `${salt.toString('hex')}:${hash.toString('hex')}`
}

export function verifyAuthKey(authKey: Buffer, stored: string): boolean {
  const match = /^([0-9a-f]{32}):([0-9a-f]{64})$/i.exec(stored)
  if (!match) return false
  const salt = Buffer.from(match[1], 'hex')
  const expected = Buffer.from(match[2], 'hex')
  const actual = scryptSync(authKey, salt, KEY_LEN, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P })
  return timingSafeEqual(actual, expected)
}

export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function createSessionToken(): string {
  return randomBytes(32).toString('base64url')
}

export function tokensMatch(left: string, right: string): boolean {
  const a = createHash('sha256').update(left).digest()
  const b = createHash('sha256').update(right).digest()
  return timingSafeEqual(a, b)
}

export function decodeAuthKey(value: unknown): Buffer | null {
  if (typeof value !== 'string' || value.length < 40 || value.length > 88) {
    return null
  }
  try {
    const buffer = Buffer.from(value, 'base64')
    if (buffer.length !== 32) return null
    return buffer
  } catch {
    return null
  }
}
