import { describe, expect, it } from 'vitest'
import { filterItems } from './search.ts'

const items = [
  {
    id: '1',
    title: 'Nubank',
    username: 'william',
    password: 'x',
    url: 'https://nubank.com.br',
    notes: '',
    category: 'site' as const,
  },
  {
    id: '2',
    title: 'Gmail pessoal',
    username: 'william@example.com',
    password: 'x',
    url: '',
    notes: 'recuperação',
    category: 'email' as const,
  },
  {
    id: '3',
    title: 'Steam',
    username: 'williamclown',
    password: 'x',
    url: '',
    notes: '',
    category: 'jogo' as const,
  },
]

describe('busca do cofre', () => {
  it('filtra por categoria e encontra título, usuário ou nota', () => {
    expect(filterItems(items, '', 'jogo').map((item) => item.title)).toEqual(['Steam'])
    expect(filterItems(items, 'gmail', 'todas').map((item) => item.title)).toEqual(['Gmail pessoal'])
    expect(filterItems(items, 'recuperação', 'todas').map((item) => item.title)).toEqual(['Gmail pessoal'])
    expect(filterItems(items, 'nubank', 'email')).toEqual([])
  })
})
