export type VaultStatus = {
  initialized: boolean
  salt: string | null
  setupProtected: boolean
}

export type EncryptedItem = {
  id: string
  iv: string
  ciphertext: string
  updatedAt: string
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    credentials: 'include',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  })
  const payload = (await response.json().catch(() => ({}))) as { error?: string } & T
  if (!response.ok) {
    throw new Error(payload.error ?? 'Não foi possível falar com o cofre.')
  }
  return payload
}

export function getVaultStatus(): Promise<VaultStatus> {
  return request<VaultStatus>('/api/vault')
}

export function setupVault(salt: string, authKey: string, setupToken?: string): Promise<{ ok: true }> {
  return request('/api/vault/setup', {
    method: 'POST',
    body: JSON.stringify({ salt, authKey, setupToken }),
  })
}

export function unlockVault(authKey: string): Promise<{ ok: true }> {
  return request('/api/vault/unlock', {
    method: 'POST',
    body: JSON.stringify({ authKey }),
  })
}

export function lockVault(): Promise<{ ok: true }> {
  return request('/api/vault/lock', { method: 'POST' })
}

export function listEncryptedItems(): Promise<{ items: EncryptedItem[] }> {
  return request('/api/items')
}

export function saveEncryptedItem(
  id: string,
  iv: string,
  ciphertext: string,
): Promise<{ ok: true }> {
  return request(`/api/items/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ iv, ciphertext }),
  })
}

export function deleteEncryptedItem(id: string): Promise<{ ok: true }> {
  return request(`/api/items/${id}`, { method: 'DELETE' })
}
