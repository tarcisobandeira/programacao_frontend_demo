'use client'
/**
 * Página de administração de usuários: listagem, criação, edição e ativação/desativação.
 * Acesso restrito a perfil ADMIN.
 */
import { useState } from 'react'
import { apiFetch } from '@/lib/mock'
import { useAuth } from '@/context/AuthContext'
import { useUsuarios } from '@/hooks/useUsuarios'
import { Usuario } from '@/types/Usuario'
import AdminGuard from '@/components/AdminGuard'
import UsuarioModal from '@/components/UsuarioModal'
import { fmtData } from '@/lib/formatarData'

export default function AdminPage() {
  const { usuario } = useAuth()
  const { dados, loading, error, recarregar } = useUsuarios()

  const [modal, setModal] = useState<{ modo: 'criar' | 'editar'; usuario: Usuario | null } | null>(null)
  const [salvandoId, setSalvandoId] = useState<number | null>(null)
  const [busca, setBusca] = useState('')

  // Regra de segurança: um admin não pode desativar nem trocar o perfil de OUTRO admin.
  const ehOutroAdmin = (u: Usuario) => u.perfil === 'ADMIN' && u.id !== usuario?.id

  // (Des)ativa um usuário via endpoint dedicado (POST /update/usuario/ativo).
  const alternarAtivo = async (u: Usuario) => {
    // Impede desativar outro admin (defesa também no handler, não só na UI).
    if (u.ativo === 1 && ehOutroAdmin(u)) return
    setSalvandoId(u.id)
    try {
      const res = await apiFetch(`/update/usuario/ativo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: u.id, ativo: u.ativo === 1 ? 0 : 1 }),
      })
      if (!res.ok) throw new Error('falha')
      recarregar()
    } catch {
      // silencioso: a lista permanece como está; o usuário pode tentar de novo
    } finally {
      setSalvandoId(null)
    }
  }

  const filtrados = busca.trim()
    ? dados.filter((u) => {
        const t = busca.trim().toLowerCase()
        return (
          u.nome?.toLowerCase().includes(t) ||
          u.login?.toLowerCase().includes(t) ||
          u.perfil?.toLowerCase().includes(t)
        )
      })
    : dados

  const badgePerfil = (perfil: string) =>
    perfil === 'ADMIN'
      ? 'px-2 py-0.5 rounded text-xs font-semibold theme-toggle-btn-active'
      : 'px-2 py-0.5 rounded text-xs font-medium theme-toggle'

  return (
    <AdminGuard>
    <div className="flex flex-col flex-1 min-h-0">
      {/* Barra de ações */}
      <div className="flex items-center gap-3 px-4 py-2 border-b theme-filter-bar">
        <span className="text-xs font-semibold uppercase tracking-widest theme-text-secondary">
          Usuários
        </span>
        <input
          type="text"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar nome, login ou perfil"
          className="text-xs px-2 py-1 rounded w-56 theme-filter-input"
        />
        {!loading && (
          <span className="text-xs theme-text-muted">{filtrados.length} usuário(s)</span>
        )}
        <button
          onClick={() => setModal({ modo: 'criar', usuario: null })}
          className="ml-auto px-3 py-1.5 rounded text-xs font-medium cursor-pointer theme-toggle-btn-active"
        >
          + Novo usuário
        </button>
      </div>

      {loading && (
        <div className="flex flex-1 items-center justify-center text-sm theme-text-muted">
          Carregando...
        </div>
      )}
      {error && (
        <div className="flex flex-1 items-center justify-center text-sm text-red-500">
          Erro: {error}
        </div>
      )}

      {!loading && !error && (
        <>
          {/* Desktop: tabela */}
          <div className="hidden md:block flex-1 overflow-auto min-h-0">
            <table className="tabela-fonte w-full theme-table">
              <thead>
                <tr>
                  {['Nome', 'Login', 'Perfil', 'Status', 'Criado em', 'Ações'].map((h) => (
                    <th
                      key={h}
                      className="px-3 py-2 text-left border font-medium whitespace-nowrap theme-thead"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtrados.map((u, idx) => (
                  <tr key={u.id} className={idx % 2 === 0 ? 'theme-row-even' : 'theme-row-odd'}>
                    <td className="px-3 py-2 border theme-border-table theme-text-primary">{u.nome}</td>
                    <td className="px-3 py-2 border theme-border-table theme-text-secondary">{u.login}</td>
                    <td className="px-3 py-2 border theme-border-table">
                      <span className={badgePerfil(u.perfil)}>{u.perfil}</span>
                    </td>
                    <td className="px-3 py-2 border theme-border-table">
                      <span className={u.ativo === 1 ? 'text-green-500 text-xs font-medium' : 'theme-text-muted text-xs'}>
                        {u.ativo === 1 ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td className="px-3 py-2 border theme-border-table whitespace-nowrap theme-text-muted text-xs">
                      {fmtData(u.criadoEm) ?? '—'}
                    </td>
                    <td className="px-3 py-2 border theme-border-table whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setModal({ modo: 'editar', usuario: u })}
                          className="px-2 py-1 rounded text-xs cursor-pointer theme-toggle theme-text-secondary"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => alternarAtivo(u)}
                          disabled={salvandoId === u.id || (u.ativo === 1 && ehOutroAdmin(u))}
                          title={u.ativo === 1 && ehOutroAdmin(u) ? 'Não é possível desativar outro administrador' : undefined}
                          className={`px-2 py-1 rounded text-xs cursor-pointer theme-toggle disabled:opacity-40 disabled:cursor-not-allowed ${
                            u.ativo === 1 ? 'text-red-500' : 'text-green-500'
                          }`}
                        >
                          {u.ativo === 1 ? 'Desativar' : 'Ativar'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtrados.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-3 py-6 text-center text-sm theme-text-muted border theme-border-table">
                      Nenhum usuário encontrado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile: cards */}
          <div className="md:hidden flex-1 overflow-auto min-h-0 p-3 space-y-3">
            {filtrados.map((u) => (
              <div key={u.id} className="rounded-lg p-3 border theme-border-table theme-modal">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold theme-text-primary">{u.nome}</span>
                  <span className={`ml-auto ${badgePerfil(u.perfil)}`}>{u.perfil}</span>
                </div>
                <div className="mt-1 text-xs theme-text-muted">{u.login}</div>
                <div className="mt-1 flex items-center gap-2 text-xs">
                  <span className={u.ativo === 1 ? 'text-green-500 font-medium' : 'theme-text-muted'}>
                    {u.ativo === 1 ? 'Ativo' : 'Inativo'}
                  </span>
                  {u.criadoEm && <span className="theme-text-muted">· {fmtData(u.criadoEm)}</span>}
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    onClick={() => setModal({ modo: 'editar', usuario: u })}
                    className="flex-1 px-2 py-1.5 rounded text-xs cursor-pointer theme-toggle theme-text-secondary"
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => alternarAtivo(u)}
                    disabled={salvandoId === u.id || (u.ativo === 1 && ehOutroAdmin(u))}
                    title={u.ativo === 1 && ehOutroAdmin(u) ? 'Não é possível desativar outro administrador' : undefined}
                    className={`flex-1 px-2 py-1.5 rounded text-xs cursor-pointer theme-toggle disabled:opacity-40 disabled:cursor-not-allowed ${
                      u.ativo === 1 ? 'text-red-500' : 'text-green-500'
                    }`}
                  >
                    {u.ativo === 1 ? 'Desativar' : 'Ativar'}
                  </button>
                </div>
              </div>
            ))}
            {filtrados.length === 0 && (
              <div className="text-center text-sm theme-text-muted py-6">
                Nenhum usuário encontrado.
              </div>
            )}
          </div>
        </>
      )}

      {modal && (
        <UsuarioModal
          usuario={modal.usuario}
          bloquearPerfil={!!modal.usuario && ehOutroAdmin(modal.usuario)}
          onClose={() => setModal(null)}
          onSalvo={recarregar}
        />
      )}
    </div>
    </AdminGuard>
  )
}
