'use client'
/**
 * Contexto de autenticação: mantém o usuário logado, persiste em localStorage
 * e expõe entrar/sair para toda a aplicação via useAuth().
 */
import { createContext, useContext, useEffect, useState } from 'react'
import { Usuario } from '@/types/Usuario'
import { IS_DEMO } from '@/lib/mock'

/** Usuário fixo do modo demo: já entra logado, com acesso a todas as áreas. */
export const USUARIO_DEMO: Usuario = {
  id: 1,
  login: 'demo',
  nome: 'Usuário Demo',
  perfil: 'ADMIN',
  ativo: 1,
}

type AuthContextType = {
  usuario: Usuario | null
  logado: boolean
  entrar: (login: string, senha: string) => Promise<boolean>
  sair: () => void
}

const AuthContext = createContext<AuthContextType>({
  usuario: null,
  logado: false,
  entrar: async () => false,
  sair: () => {},
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // No modo demo o usuário é fixo desde o primeiro render (servidor e cliente
  // iguais, sem mismatch de hidratação) e entrar/sair não fazem nada.
  const [usuario, setUsuario] = useState<Usuario | null>(IS_DEMO ? USUARIO_DEMO : null)

  // Carrega o usuário salvo uma vez, no mount (evita mismatch de hidratação).
  useEffect(() => {
    if (IS_DEMO) return
    try {
      const salvo = localStorage.getItem('usuario')
      if (salvo) {
        try { setUsuario(JSON.parse(salvo)) }
        catch { localStorage.removeItem('usuario') }
      }
    } catch { /* SecurityError — storage inacessível (modo privado) */ }
  }, [])

  const entrar = async (login: string, senha: string): Promise<boolean> => {
    if (IS_DEMO) return true
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ login, senha }),
    })
    if (!res.ok) return false // 401 = credenciais inválidas

    const u: Usuario = await res.json()
    setUsuario(u)
    try { localStorage.setItem('usuario', JSON.stringify(u)) } catch { /* QuotaExceededError */ }
    return true
  }

  const sair = () => {
    if (IS_DEMO) return
    setUsuario(null)
    try { localStorage.removeItem('usuario') } catch { /* noop */ }
  }

  return (
    <AuthContext.Provider value={{ usuario, logado: usuario !== null, entrar, sair }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
