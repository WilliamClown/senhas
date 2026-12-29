import type { ItemCategory, VaultItemPlain } from './vault-item.ts'

export type SearchableItem = VaultItemPlain & { id: string }

export function filterItems(
  items: SearchableItem[],
  query: string,
  filter: 'todas' | ItemCategory,
): SearchableItem[] {
  const needle = query.trim().toLowerCase()
  return items.filter((item) => {
    if (filter !== 'todas' && item.category !== filter) return false
    if (!needle) return true
    return `${item.title} ${item.username} ${item.url} ${item.notes}`.toLowerCase().includes(needle)
  })
}
