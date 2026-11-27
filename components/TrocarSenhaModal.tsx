'use client'
/**
 * Modal para troca de senha do usuário autenticado; fecha automaticamente após sucesso.
 */
import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/mock'
import { Usuario } from '@/types/Usuario'

export default function TrocarSenhaModal({
  usuario,
  onClose,
}: {
  usuario: Usuario
  onClose: () => void
}) {
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [mostrar, setMostrar] = useState(false)
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [sucesso, setSucesso] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const podeSalvar = novaSenha.length >= 1 && novaSenha === confirmar

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!podeSalvar) return
    setErro(null)
    setCarregando(true)
    try {
      const res = await apiFetch(`/update/usuario`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: usuario.id,
          nome: usuario.nome,
          perfil: usuario.perfil,
          senha: novaSenha,
        }),
      })
      if (!res.ok) throw new Error('falha')
      setSucesso(true)
      setTimeout(onClose, 1200)
    } catch {
      setErro('Não foi possível alterar a senha. Tente novamente.')
    } finally {
      setCarregando(false)
    }
  }

  const EyeIcon = ({ fechado }: { fechado: boolean }) =>
    fechado ? (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    ) : (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    )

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
          <span className="text-sm font-semibold theme-text-primary">Trocar senha</span>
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
          <div className="flex flex-col gap-1">
            <span className="text-xs theme-text-secondary">Usuário</span>
            <span className="text-sm px-2 py-1.5 rounded theme-filter-input opacity-60 cursor-not-allowed">
              {usuario.login}
            </span>
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-xs theme-text-secondary">Nova senha</span>
            <div className="relative">
              <input
                type={mostrar ? 'text' : 'password'}
                value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
                autoFocus
                required
                className="w-full text-sm px-2 py-1.5 pr-9 rounded theme-filter-input"
              />
              <button
                type="button"
                onClick={() => setMostrar((v) => !v)}
                title={mostrar ? 'Ocultar senha' : 'Mostrar senha'}
                className="absolute right-1 top-1/2 -translate-y-1/2 p-1 rounded cursor-pointer theme-text-muted theme-header-btn"
              >
                <EyeIcon fechado={mostrar} />
              </button>
            </div>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs theme-text-secondary">Confirmar nova senha</span>
            <div className="relative">
              <input
                type={mostrar ? 'text' : 'password'}
                value={confirmar}
                onChange={(e) => setConfirmar(e.target.value)}
                required
                className="w-full text-sm px-2 py-1.5 pr-9 rounded theme-filter-input"
              />
            </div>
            {confirmar && novaSenha !== confirmar && (
              <span className="text-xs text-red-500">Senhas não conferem.</span>
            )}
          </label>

          {erro && <span className="text-xs text-red-500">{erro}</span>}
          {sucesso && <span className="text-xs text-green-500">Senha alterada com sucesso!</span>}

          <button
            type="submit"
            disabled={carregando || !podeSalvar || sucesso}
            className="mt-1 px-3 py-1.5 rounded text-sm font-medium transition-colors cursor-pointer theme-toggle-btn-active disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {carregando ? 'Salvando...' : 'Alterar senha'}
          </button>
        </div>
      </form>
    </div>
  )
}
