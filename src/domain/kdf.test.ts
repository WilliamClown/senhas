import { describe, expect, it } from 'vitest'
import { authKeyToBase64, createKdfSalt, deriveKeys } from './kdf.ts'
import { decryptItem, encryptItem } from './cipher.ts'
import { generatePassword } from './password-generator.ts'
import { parseVaultItem, validateItem } from './vault-item.ts'

describe('cofre crypto', () => {
  it('deriva a mesma chave de autenticação para a mesma senha e o mesmo sal', async () => {
    const salt = createKdfSalt()
    const first = await deriveKeys('senha-mestra-forte', salt)
    const second = await deriveKeys('senha-mestra-forte', salt)
    expect(authKeyToBase64(first.authKey)).toBe(authKeyToBase64(second.authKey))
  })

  it('cifra e decifra um item com a chave do cofre', async () => {
    const keys = await deriveKeys('senha-mestra-forte', createKdfSalt())
    const id = '2f1c0a6e-7b44-4d1a-9c3e-1a2b3c4d5e6f'
    const item = {
      title: 'E-mail pessoal',
      username: 'william@example.com',
      password: 'segredo',
      url: 'https://mail.example.com',
      notes: '',
      category: 'email' as const,
    }
    const blob = await encryptItem(keys.vaultKey, id, item)
    await expect(decryptItem(keys.vaultKey, id, blob.iv, blob.ciphertext)).resolves.toEqual(item)
  })

  it('recusa item cifrado aberto com outro identificador', async () => {
    const keys = await deriveKeys('senha-mestra-forte', createKdfSalt())
    const item = {
      title: 'Steam',
      username: 'william',
      password: 'segredo',
      url: '',
      notes: '',
      category: 'jogo' as const,
    }
    const blob = await encryptItem(keys.vaultKey, '2f1c0a6e-7b44-4d1a-9c3e-1a2b3c4d5e6f', item)
    await expect(
      decryptItem(keys.vaultKey, 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee', blob.iv, blob.ciphertext),
    ).rejects.toThrow()
  })

  it('recusa senha mestra curta', async () => {
    await expect(deriveKeys('curta', createKdfSalt())).rejects.toThrow(/10 caracteres/)
  })

  it('gera senha com o tamanho pedido e classes misturadas', () => {
    const password = generatePassword(20)
    expect(password).toHaveLength(20)
    expect(password).toMatch(/[a-z]/)
    expect(password).toMatch(/[A-Z]/)
    expect(password).toMatch(/[0-9]/)
  })

  it('valida título e senha do item', () => {
    expect(
      validateItem({
        title: '',
        username: '',
        password: 'x',
        url: '',
        notes: '',
        category: 'site',
      }),
    ).toMatch(/título/)
  })

  it('recusa item descriptografado sem categoria válida', () => {
    expect(() => parseVaultItem({ title: 'X', password: 'y', category: 'outro' })).toThrow(/ilegível/)
  })
})
