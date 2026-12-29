import { base64ToBytes, bytesToBase64, randomBytes, toArrayBuffer, utf8Bytes, utf8Text } from './bytes.ts'
import { parseVaultItem, type VaultItemPlain } from './vault-item.ts'

const IV_BYTES = 12

export async function encryptItem(
  vaultKey: CryptoKey,
  itemId: string,
  item: VaultItemPlain,
): Promise<{ iv: string; ciphertext: string }> {
  const iv = randomBytes(IV_BYTES)
  const encoded = utf8Bytes(JSON.stringify(item))
  const cipher = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: toArrayBuffer(iv),
      additionalData: toArrayBuffer(utf8Bytes(itemId)),
    },
    vaultKey,
    toArrayBuffer(encoded),
  )

  return {
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(cipher)),
  }
}

export async function decryptItem(
  vaultKey: CryptoKey,
  itemId: string,
  iv: string,
  ciphertext: string,
): Promise<VaultItemPlain> {
  const plain = await crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: toArrayBuffer(base64ToBytes(iv)),
      additionalData: toArrayBuffer(utf8Bytes(itemId)),
    },
    vaultKey,
    toArrayBuffer(base64ToBytes(ciphertext)),
  )

  return parseVaultItem(JSON.parse(utf8Text(new Uint8Array(plain))) as unknown)
}
