'use client'
/**
 * Ações de escrita da imagem (adicionar/editar/remover). Só renderiza para usuários com perfil IMAGENS ou ADMIN.
 */
import { useRef, useState } from 'react'
import { apiFetch } from '@/lib/mock'
import { useAuth } from '@/context/AuthContext'

const TAMANHO_MAX = 100 * 1024 * 1024 // 100MB

const PlusIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
  </svg>
)
const EditIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
)
const TrashIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </svg>
)

// Ações de escrita da imagem (adicionar/editar/remover).
// Só renderiza para usuário logado. `onChange` avisa a tela pai após sucesso.
export default function AcoesImagem({
  tipo,
  chave,
  temImagem,
  onChange,
}: {
  tipo: 'PA' | 'CM'
  chave: string
  temImagem: boolean
  onChange?: () => void
}) {
  const { usuario } = useAuth()
  const inputRef = useRef<HTMLInputElement>(null)
  const [ocupado, setOcupado] = useState(false)

  const podeGerenciar = usuario?.perfil === 'IMAGENS' || usuario?.perfil === 'ADMIN'

  if (!podeGerenciar) return <span className="theme-text-muted">—</span>

  const escolherArquivo = () => inputRef.current?.click()

  const aoSelecionar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const arquivo = e.target.files?.[0]
    e.target.value = '' // permite reescolher o mesmo arquivo depois
    if (!arquivo) return

    if (!arquivo.type.startsWith('image/')) {
      alert('O arquivo precisa ser uma imagem.')
      return
    }
    if (arquivo.size > TAMANHO_MAX) {
      alert('A imagem excede o limite de 100MB.')
      return
    }

    const form = new FormData()
    form.append('tipo', tipo)
    form.append('chave', chave)
    form.append('arquivo', arquivo)
    form.append('usuario', usuario?.login ?? '')

    setOcupado(true)
    try {
      const res = await apiFetch(`/add/imagem`, { method: 'POST', body: form })
      if (!res.ok) throw new Error()
      onChange?.()
    } catch {
      alert('Falha ao enviar a imagem.')
    } finally {
      setOcupado(false)
    }
  }

  const remover = async () => {
    if (!confirm(`Remover a imagem de ${tipo} ${chave}?`)) return
    setOcupado(true)
    try {
      const params = new URLSearchParams({ usuario: usuario?.login ?? '' })
      const res = await apiFetch(`/imagem/${tipo}/${chave}?${params}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      onChange?.()
    } catch {
      alert('Falha ao remover a imagem.')
    } finally {
      setOcupado(false)
    }
  }

  const btn = 'inline-flex items-center gap-1 px-2 py-1 rounded transition-colors cursor-pointer theme-header-btn disabled:opacity-40 disabled:cursor-not-allowed'

  return (
    <div className="flex items-center justify-center gap-1">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={aoSelecionar}
        className="hidden"
      />
      <button onClick={escolherArquivo} disabled={ocupado || temImagem} title="Adicionar imagem" className={`${btn} theme-text-secondary`}>
        <PlusIcon /> Adicionar
      </button>
      <button onClick={escolherArquivo} disabled={ocupado || !temImagem} title="Editar (substituir) imagem" className={`${btn} theme-text-secondary`}>
        <EditIcon /> Editar
      </button>
      <button onClick={remover} disabled={ocupado || !temImagem} title="Remover imagem" className={`${btn} text-red-500`}>
        <TrashIcon /> Remover
      </button>
    </div>
  )
}
