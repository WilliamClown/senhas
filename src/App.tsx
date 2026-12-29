import { useEffect, useMemo, useState } from 'react'
import {
  deleteEncryptedItem,
  getVaultStatus,
  listEncryptedItems,
  lockVault,
  saveEncryptedItem,
  setupVault,
  unlockVault,
} from './data/api.ts'
import { decryptItem, encryptItem } from './domain/cipher.ts'
import { authKeyToBase64, createKdfSalt, deriveKeys } from './domain/kdf.ts'
import { generatePassword } from './domain/password-generator.ts'
import { filterItems } from './domain/search.ts'
import {
  categoryLabel,
  emptyItem,
  ITEM_CATEGORIES,
  validateItem,
  type ItemCategory,
  type VaultItemPlain,
} from './domain/vault-item.ts'

type OpenItem = VaultItemPlain & { id: string }

type Pane = 'list' | 'detail' | 'form'

const IDLE_MS = 10 * 60 * 1000

export default function App() {
  const [ready, setReady] = useState(false)
  const [initialized, setInitialized] = useState(false)
  const [setupProtected, setSetupProtected] = useState(false)
  const [salt, setSalt] = useState<string | null>(null)
  const [vaultKey, setVaultKey] = useState<CryptoKey | null>(null)
  const [items, setItems] = useState<OpenItem[]>([])
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'todas' | ItemCategory>('todas')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [draft, setDraft] = useState<VaultItemPlain>(emptyItem())
  const [editingId, setEditingId] = useState<string | null>(null)
  const [pane, setPane] = useState<Pane>('list')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [setupToken, setSetupToken] = useState('')
  const [reveal, setReveal] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    getVaultStatus()
      .then((status) => {
        setInitialized(status.initialized)
        setSalt(status.salt)
        setSetupProtected(status.setupProtected)
        setReady(true)
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Não foi possível abrir o cofre.')
        setReady(true)
      })
  }, [])

  const visible = useMemo(() => filterItems(items, query, filter), [items, query, filter])
  const selected = items.find((item) => item.id === selectedId) ?? null

  async function openWithPassword(mode: 'setup' | 'unlock') {
    setBusy(true)
    setError(null)
    try {
      if (mode === 'setup' && password !== confirm) {
        throw new Error('A confirmação não confere com a senha mestra.')
      }
      const nextSalt = mode === 'setup' ? createKdfSalt() : salt
      if (!nextSalt) throw new Error('O cofre ainda não tem sal. Recarregue a página.')
      const keys = await deriveKeys(password, nextSalt)
      const authKey = authKeyToBase64(keys.authKey)
      if (mode === 'setup') {
        await setupVault(nextSalt, authKey, setupProtected ? setupToken : undefined)
        setInitialized(true)
        setSalt(nextSalt)
        setItems([])
      } else {
        await unlockVault(authKey)
        const listed = await listEncryptedItems()
        const opened: OpenItem[] = []
        for (const row of listed.items) {
          const plain = await decryptItem(keys.vaultKey, row.id, row.iv, row.ciphertext)
          opened.push({ id: row.id, ...plain })
        }
        setItems(opened)
      }
      setVaultKey(keys.vaultKey)
      setPassword('')
      setConfirm('')
      setSetupToken('')
      setPane('list')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Não foi possível desbloquear o cofre.')
    } finally {
      setBusy(false)
    }
  }

  async function persist(item: OpenItem) {
    if (!vaultKey) return
    const blob = await encryptItem(vaultKey, item.id, item)
    await saveEncryptedItem(item.id, blob.iv, blob.ciphertext)
  }

  async function saveDraft() {
    const problem = validateItem(draft)
    if (problem) {
      setError(problem)
      return
    }
    setBusy(true)
    setError(null)
    try {
      const id = editingId ?? crypto.randomUUID()
      const next = { id, ...draft, title: draft.title.trim() }
      await persist(next)
      setItems((current) => {
        const without = current.filter((item) => item.id !== id)
        return [next, ...without]
      })
      setSelectedId(id)
      setPane('detail')
      setNotice('Senha guardada.')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Não foi possível guardar a senha.')
    } finally {
      setBusy(false)
    }
  }

  async function removeSelected() {
    if (!selected) return
    if (!window.confirm(`Excluir a senha “${selected.title}”?`)) return
    setBusy(true)
    setError(null)
    try {
      await deleteEncryptedItem(selected.id)
      setItems((current) => current.filter((item) => item.id !== selected.id))
      setSelectedId(null)
      setPane('list')
      setNotice('Senha excluída.')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Não foi possível excluir.')
    } finally {
      setBusy(false)
    }
  }

  async function copySecret(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value)
      setNotice(`${label} copiado.`)
    } catch {
      setError('Não foi possível copiar. Selecione o texto e copie manualmente.')
    }
  }

  async function lock() {
    await lockVault().catch(() => undefined)
    setVaultKey(null)
    setItems([])
    setSelectedId(null)
    setReveal(false)
    setNotice(null)
    setQuery('')
    setPane('list')
  }

  useEffect(() => {
    if (!vaultKey) return
    let timer = window.setTimeout(() => {
      void lock()
    }, IDLE_MS)
    const bump = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        void lock()
      }, IDLE_MS)
    }
    window.addEventListener('pointerdown', bump)
    window.addEventListener('keydown', bump)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('pointerdown', bump)
      window.removeEventListener('keydown', bump)
    }
  }, [vaultKey])

  if (!ready) {
    return (
      <main className="auth-screen">
        <p>Abrindo o cofre…</p>
      </main>
    )
  }

  if (!vaultKey) {
    return (
      <main className="auth-screen">
        <form
          className="auth-card"
          onSubmit={(event) => {
            event.preventDefault()
            void openWithPassword(initialized ? 'unlock' : 'setup')
          }}
        >
          <h1>{initialized ? 'Desbloquear cofre' : 'Criar cofre'}</h1>
          <p>
            {initialized
              ? 'Digite a senha mestra. Ela não é enviada ao servidor.'
              : 'Escolha uma senha mestra com pelo menos 10 caracteres. Sem ela o cofre não abre.'}
          </p>
          {error ? <p className="error">{error}</p> : null}
          {!initialized && setupProtected ? (
            <>
              <label htmlFor="setup-token">Código de criação</label>
              <input
                id="setup-token"
                autoComplete="off"
                value={setupToken}
                onChange={(event) => setSetupToken(event.target.value)}
              />
            </>
          ) : null}
          <label htmlFor="master">Senha mestra</label>
          <input
            id="master"
            type="password"
            autoComplete={initialized ? 'current-password' : 'new-password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {!initialized ? (
            <>
              <label htmlFor="confirm">Confirmar senha mestra</label>
              <input
                id="confirm"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
              />
            </>
          ) : null}
          <button className="btn" type="submit" disabled={busy}>
            {busy ? 'Abrindo…' : initialized ? 'Desbloquear' : 'Criar cofre'}
          </button>
        </form>
      </main>
    )
  }

  return (
    <div className="shell" data-pane={pane}>
      <header className="topbar">
        <strong>Cofre GBAINFO</strong>
        <button className="btn-ghost" type="button" onClick={() => void lock()}>
          Bloquear
        </button>
      </header>

      <aside className="rail">
        <h1 className="brand">Cofre GBAINFO</h1>
        <button
          className={`cat ${filter === 'todas' ? 'active' : ''}`}
          type="button"
          onClick={() => setFilter('todas')}
        >
          Todas
        </button>
        {ITEM_CATEGORIES.map((category) => (
          <button
            key={category}
            className={`cat ${filter === category ? 'active' : ''}`}
            type="button"
            onClick={() => setFilter(category)}
          >
            {category === 'email' ? 'E-mails' : category === 'jogo' ? 'Jogos' : 'Sites'}
          </button>
        ))}
        <div className="row-actions rail-lock">
          <button className="btn-ghost" type="button" onClick={() => void lock()}>
            Bloquear
          </button>
        </div>
      </aside>

      <section className="main list-pane">
        <div className="toolbar">
          <input
            aria-label="Buscar senha"
            placeholder="Buscar senha, site ou jogo"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <button
            className="btn"
            type="button"
            onClick={() => {
              setDraft(emptyItem(filter === 'todas' ? 'site' : filter))
              setEditingId(null)
              setPane('form')
              setError(null)
            }}
          >
            Nova senha
          </button>
        </div>
        {notice ? <p className="ok">{notice}</p> : null}
        {error ? <p className="error">{error}</p> : null}
        {visible.length === 0 ? (
          <p className="empty">
            {items.length === 0
              ? 'Nenhuma senha ainda. Guarde a primeira de um site, e-mail ou jogo.'
              : 'Nenhuma senha combina com essa busca.'}
          </p>
        ) : (
          visible.map((item) => (
            <button
              key={item.id}
              className={`item ${item.id === selectedId ? 'active' : ''}`}
              type="button"
              onClick={() => {
                setSelectedId(item.id)
                setReveal(false)
                setPane('detail')
              }}
            >
              <strong>{item.title}</strong>
              <small>
                {item.username || 'sem usuário'} · {categoryLabel(item.category)}
              </small>
            </button>
          ))
        )}
      </section>

      <aside className="detail">
        {pane === 'form' ? (
          <form
            onSubmit={(event) => {
              event.preventDefault()
              void saveDraft()
            }}
          >
            <div className="mobile-bar">
              <button className="btn-ghost" type="button" onClick={() => setPane(selected ? 'detail' : 'list')}>
                Voltar
              </button>
            </div>
            <h2>{editingId ? 'Editar senha' : 'Nova senha'}</h2>
            <label htmlFor="title">Título</label>
            <input id="title" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
            <label htmlFor="category">Tipo</label>
            <select
              id="category"
              value={draft.category}
              onChange={(event) => setDraft({ ...draft, category: event.target.value as ItemCategory })}
            >
              {ITEM_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {categoryLabel(category)}
                </option>
              ))}
            </select>
            <label htmlFor="username">Usuário ou e-mail</label>
            <input
              id="username"
              value={draft.username}
              onChange={(event) => setDraft({ ...draft, username: event.target.value })}
            />
            <label htmlFor="secret">Senha</label>
            <input
              id="secret"
              value={draft.password}
              autoComplete="off"
              onChange={(event) => setDraft({ ...draft, password: event.target.value })}
            />
            <button
              className="btn-ghost"
              type="button"
              onClick={() => setDraft({ ...draft, password: generatePassword(20) })}
            >
              Gerar senha
            </button>
            <label htmlFor="url">Endereço</label>
            <input id="url" value={draft.url} onChange={(event) => setDraft({ ...draft, url: event.target.value })} />
            <label htmlFor="notes">Notas</label>
            <textarea
              id="notes"
              value={draft.notes}
              onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
            />
            <div className="row-actions">
              <button className="btn" type="submit" disabled={busy}>
                Guardar
              </button>
              <button className="btn-ghost" type="button" onClick={() => setPane(selected ? 'detail' : 'list')}>
                Cancelar
              </button>
            </div>
          </form>
        ) : selected ? (
          <div>
            <div className="mobile-bar">
              <button className="btn-ghost" type="button" onClick={() => setPane('list')}>
                Voltar
              </button>
            </div>
            <h2>{selected.title}</h2>
            <p className="muted">{categoryLabel(selected.category)}</p>
            <label>Usuário</label>
            <div className="secret-row">
              <div className="secret">{selected.username || '—'}</div>
              {selected.username ? (
                <button className="btn-ghost" type="button" onClick={() => void copySecret(selected.username, 'Usuário')}>
                  Copiar
                </button>
              ) : null}
            </div>
            <label>Senha</label>
            <div className="secret-row">
              <div className="secret">{reveal ? selected.password : '••••••••••••'}</div>
              <button className="btn-ghost" type="button" onClick={() => setReveal((value) => !value)}>
                {reveal ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
            {selected.url ? (
              <>
                <label>Endereço</label>
                <div className="secret">{selected.url}</div>
              </>
            ) : null}
            {selected.notes ? (
              <>
                <label>Notas</label>
                <div className="secret">{selected.notes}</div>
              </>
            ) : null}
            <div className="row-actions">
              <button className="btn" type="button" onClick={() => void copySecret(selected.password, 'Senha')}>
                Copiar senha
              </button>
              <button
                className="btn-ghost"
                type="button"
                onClick={() => {
                  setDraft(selected)
                  setEditingId(selected.id)
                  setPane('form')
                }}
              >
                Editar
              </button>
              <button className="btn-danger" type="button" onClick={() => void removeSelected()}>
                Excluir
              </button>
            </div>
          </div>
        ) : (
          <p className="empty">Escolha uma senha na lista para ver e copiar.</p>
        )}
      </aside>
    </div>
  )
}
