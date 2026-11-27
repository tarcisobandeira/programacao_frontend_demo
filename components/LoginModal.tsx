'use client'
/**
 * Modal de autenticação: login e senha com toggle de visibilidade.
 */
import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'

export default function LoginModal({ onClose }: { onClose: () => void }) {
  const { entrar } = useAuth()
  const [login, setLogin] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(false)
  const [mostrarSenha, setMostrarSenha] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErro(null)
    setCarregando(true)
    try {
      const ok = await entrar(login.trim(), senha)
      if (ok) onClose()
      else setErro('Login ou senha inválidos.')
    } catch {
      setErro('Falha ao conectar. Tente novamente.')
    } finally {
      setCarregando(false)
    }
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-6 theme-modal-overlay"
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
        className="w-full max-w-sm flex flex-col rounded-lg overflow-hidden shadow-xl theme-modal"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b theme-border-table">
          <span className="text-sm font-semibold theme-text-primary">Entrar</span>
          <button
            type="button"
            onClick={onClose}
            title="Fechar"
            className="p-1 rounded cursor-pointer theme-text-muted theme-header-btn"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="flex flex-col gap-3 p-4">
          <label className="flex flex-col gap-1">
            <span className="text-xs theme-text-secondary">Login</span>
            <input
              type="text"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              autoFocus
              required
              className="text-sm px-2 py-1.5 rounded theme-filter-input"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs theme-text-secondary">Senha</span>
            <div className="relative">
              <input
                type={mostrarSenha ? 'text' : 'password'}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
                className="w-full text-sm px-2 py-1.5 pr-9 rounded theme-filter-input"
              />
              <button
                type="button"
                onClick={() => setMostrarSenha((v) => !v)}
                title={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                className="absolute right-1 top-1/2 -translate-y-1/2 p-1 rounded cursor-pointer theme-text-muted theme-header-btn"
              >
                {mostrarSenha ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </label>

          {erro && <span className="text-xs text-red-500">{erro}</span>}

          <button
            type="submit"
            disabled={carregando || !login.trim() || !senha}
            className="mt-1 px-3 py-1.5 rounded text-sm font-medium transition-colors cursor-pointer theme-toggle-btn-active disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {carregando ? 'Entrando...' : 'Entrar'}
          </button>
        </div>
      </form>
    </div>
  )
}
