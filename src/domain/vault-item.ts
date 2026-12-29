export const ITEM_CATEGORIES = ['site', 'email', 'jogo'] as const

export type ItemCategory = (typeof ITEM_CATEGORIES)[number]

export type VaultItemPlain = {
  title: string
  username: string
  password: string
  url: string
  notes: string
  category: ItemCategory
}

export type VaultItemRecord = {
  id: string
  iv: string
  ciphertext: string
  updatedAt: string
}

export function isItemCategory(value: string): value is ItemCategory {
  return (ITEM_CATEGORIES as readonly string[]).includes(value)
}

export function emptyItem(category: ItemCategory = 'site'): VaultItemPlain {
  return {
    title: '',
    username: '',
    password: '',
    url: '',
    notes: '',
    category,
  }
}

export function validateItem(item: VaultItemPlain): string | null {
  if (!item.title.trim()) {
    return 'Informe um título para encontrar esta senha depois.'
  }
  if (!item.password) {
    return 'Informe a senha que deve ser guardada.'
  }
  if (!isItemCategory(item.category)) {
    return 'Escolha se esta senha é de site, e-mail ou jogo.'
  }
  if (item.title.length > 120) {
    return 'O título pode ter no máximo 120 caracteres.'
  }
  if (item.username.length > 200) {
    return 'O usuário pode ter no máximo 200 caracteres.'
  }
  if (item.password.length > 500) {
    return 'A senha pode ter no máximo 500 caracteres.'
  }
  if (item.url.length > 500) {
    return 'O endereço pode ter no máximo 500 caracteres.'
  }
  if (item.notes.length > 4000) {
    return 'As notas podem ter no máximo 4000 caracteres.'
  }
  return null
}

export function categoryLabel(category: ItemCategory): string {
  if (category === 'email') return 'E-mail'
  if (category === 'jogo') return 'Jogo'
  return 'Site'
}

export function parseVaultItem(value: unknown): VaultItemPlain {
  if (!value || typeof value !== 'object') {
    throw new Error('O item do cofre está ilegível.')
  }
  const record = value as Record<string, unknown>
  const category = typeof record.category === 'string' ? record.category : ''
  if (!isItemCategory(category)) {
    throw new Error('O item do cofre está ilegível.')
  }
  const item: VaultItemPlain = {
    title: typeof record.title === 'string' ? record.title : '',
    username: typeof record.username === 'string' ? record.username : '',
    password: typeof record.password === 'string' ? record.password : '',
    url: typeof record.url === 'string' ? record.url : '',
    notes: typeof record.notes === 'string' ? record.notes : '',
    category,
  }
  if (validateItem(item)) {
    throw new Error('O item do cofre está ilegível.')
  }
  return item
}
