/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App.tsx'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('tela do cofre', () => {
  it('pede para criar o cofre na primeira visita', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(JSON.stringify({ initialized: false, salt: null, setupProtected: false }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )

    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Criar cofre' })).toBeInTheDocument()
    expect(screen.getByLabelText('Senha mestra')).toBeInTheDocument()
  })

  it('mostra erro quando a confirmação da senha mestra não confere', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(JSON.stringify({ initialized: false, salt: null, setupProtected: false }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )

    const user = userEvent.setup()
    render(<App />)
    await screen.findByRole('heading', { name: 'Criar cofre' })
    await user.type(screen.getByLabelText('Senha mestra'), 'senha-mestra-forte')
    await user.type(screen.getByLabelText('Confirmar senha mestra'), 'outra-senha-mestra')
    await user.click(screen.getByRole('button', { name: 'Criar cofre' }))
    expect(await screen.findByText('A confirmação não confere com a senha mestra.')).toBeInTheDocument()
  })
})
