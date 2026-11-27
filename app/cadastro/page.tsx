'use client'
/**
 * Página de cadastro de novos usuários. Acesso restrito a perfil ADMIN.
 */
import { useState } from 'react'
import { apiFetch } from '@/lib/mock'
import AdminGuard from '@/components/AdminGuard'

export default function CadastroUsuarioPage() {
  const [nome, setNome] = useState('')
  const [login, setLogin] = useState('')
  const [senha, setSenha] = useState('')
  const [perfil, setPerfil] = useState('IMAGENS')
  const [ativo, setAtivo] = useState(true)
  const [carregando, setCarregando] = useState(false)
  const [msg, setMsg] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setMsg(null)
    setCarregando(true)
    try {
      const res = await apiFetch(`/cadastro/usuario`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          login: login.trim(),
          senhaHash: senha, // senha crua; o backend faz o encode
          nome: nome.trim(),
          perfil,
          ativo: ativo ? 1 : 0,
        }),
      })
      if (!res.ok) throw new Error('falha')
      setMsg({ tipo: 'ok', texto: `Usuário "${login.trim()}" criado com sucesso.` })
      setNome(''); setLogin(''); setSenha(''); setPerfil('IMAGENS'); setAtivo(true)
    } catch {
      setMsg({ tipo: 'erro', texto: 'Não foi possível criar o usuário. Tente novamente.' })
    } finally {
      setCarregando(false)
    }
  }

  return (
    <AdminGuard>
    <div className="flex flex-1 items-center justify-center overflow-auto p-6">
      <form
        onSubmit={submit}
        className="w-full max-w-md flex flex-col rounded-lg overflow-hidden shadow-xl theme-modal"
      >
        <div className="px-4 py-3 border-b theme-border-table">
          <span className="text-sm font-semibold theme-text-primary">Criar usuário</span>
        </div>

        <div className="flex flex-col gap-3 p-4">
          <label className="flex flex-col gap-1">
            <span className="text-xs theme-text-secondary">Nome</span>
            <input
              type="text" value={nome} onChange={(e) => setNome(e.target.value)} required
              className="text-sm px-2 py-1.5 rounded theme-filter-input"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs theme-text-secondary">Login</span>
            <input
              type="text" value={login} onChange={(e) => setLogin(e.target.value)} required
              className="text-sm px-2 py-1.5 rounded theme-filter-input"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs theme-text-secondary">Senha</span>
            <input
              type="password" value={senha} onChange={(e) => setSenha(e.target.value)} required
              className="text-sm px-2 py-1.5 rounded theme-filter-input"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs theme-text-secondary">Perfil</span>
            <select
              value={perfil} onChange={(e) => setPerfil(e.target.value)} required
              className="text-sm px-2 py-1.5 rounded theme-filter-input"
            >
              <option value="IMAGENS">IMAGENS</option>
              <option value="PROTOCOLOS">PROTOCOLO</option>
              <option value="ADMIN">ADMIN</option>
            </select>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} />
            <span className="text-xs theme-text-secondary">Ativo</span>
          </label>

          {msg && (
            <span className={`text-xs ${msg.tipo === 'ok' ? 'text-green-500' : 'text-red-500'}`}>
              {msg.texto}
            </span>
          )}

          <button
            type="submit"
            disabled={carregando || !nome.trim() || !login.trim() || !senha || !perfil}
            className="mt-1 px-3 py-1.5 rounded text-sm font-medium transition-colors cursor-pointer theme-toggle-btn-active disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {carregando ? 'Criando...' : 'Criar usuário'}
          </button>
        </div>
      </form>
    </div>
    </AdminGuard>
  )
}
