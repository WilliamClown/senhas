import { base64ToBytes, bytesToBase64, randomBytes, toArrayBuffer, utf8Bytes } from './bytes.ts'

export const KDF_ITERATIONS = 600_000
export const KDF_SALT_BYTES = 16
export const AUTH_KEY_BYTES = 32
export const VAULT_KEY_BYTES = 32

export type DerivedKeys = {
  authKey: Uint8Array
  vaultKey: CryptoKey
}

export function createKdfSalt(): string {
  return bytesToBase64(randomBytes(KDF_SALT_BYTES))
}

export async function deriveKeys(
  masterPassword: string,
  saltBase64: string,
): Promise<DerivedKeys> {
  if (masterPassword.length < 10) {
    throw new Error('A senha mestra precisa ter pelo menos 10 caracteres.')
  }

  const material = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(utf8Bytes(masterPassword)),
    'PBKDF2',
    false,
    ['deriveBits'],
  )

  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: toArrayBuffer(base64ToBytes(saltBase64)),
      iterations: KDF_ITERATIONS,
    },
    material,
    (AUTH_KEY_BYTES + VAULT_KEY_BYTES) * 8,
  )

  const derived = new Uint8Array(bits)
  const authKey = derived.slice(0, AUTH_KEY_BYTES)
  const vaultRaw = derived.slice(AUTH_KEY_BYTES)

  const vaultKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(vaultRaw),
    { name: 'AES-GCM' },
    false,
    ['encrypt', 'decrypt'],
  )

  return { authKey, vaultKey }
}

export function authKeyToBase64(authKey: Uint8Array): string {
  return bytesToBase64(authKey)
}
