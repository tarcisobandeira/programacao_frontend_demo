'use client'
/**
 * Cabeçalho global: logo/voltar, título da seção, controles de vista/fonte/tema e menu de usuário (desktop + mobile).
 */
import { Suspense, useState } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { useRecurso, Vista, Tema, FONTES_TABELA } from '@/context/RecursoContext'
import { useAuth } from '@/context/AuthContext'
import LoginModal from '@/components/LoginModal'
import TrocarSenhaModal from '@/components/TrocarSenhaModal'
import { IS_DEMO } from '@/lib/mock'

const VISTAS: { value: Vista; label: string }[] = [
  { value: 'simples',  label: 'Simples'  },
  { value: 'completa', label: 'Completa' },
]

const SunIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="5" />
    <line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
    <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
  </svg>
)

const MoonIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </svg>
)

const TEMAS: { value: Tema; icon: React.ReactNode }[] = [
  { value: 'light', icon: <SunIcon /> },
  { value: 'dark',  icon: <MoonIcon /> },
]

const UserIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
)

const ChevronDown = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 12 15 18 9" />
  </svg>
)

const LogoutIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" y1="12" x2="9" y2="12" />
  </svg>
)

const BackIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="19" y1="12" x2="5" y2="12" />
    <polyline points="12 19 5 12 12 5" />
  </svg>
)

const MenuIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="3" y1="12" x2="21" y2="12" />
    <line x1="3" y1="6" x2="21" y2="6" />
    <line x1="3" y1="18" x2="21" y2="18" />
  </svg>
)

// Logo do app (mesmas barras do favicon). Fundo transparente e barras em
// currentColor — acompanham a cor do tema (claro/escuro).
const LogoIcon = () => (
  <svg width="28" height="28" viewBox="0 0 64 64" fill="currentColor" className="shrink-0">
    <rect x="12" y="20" width="40" height="7" rx="3.5" />
    <rect x="12" y="30.5" width="26" height="7" rx="3.5" />
    <rect x="12" y="41" width="34" height="7" rx="3.5" />
  </svg>
)

const PROTOCOLO_ABAS = [
  { param: 'protocolo', label: 'Protocolo'  },
  { param: 'modelo',    label: 'Modelo'     },
  { param: 'ligacao',   label: 'Ligação'    },
  { param: 'seq',       label: 'Seq. Cores' },
]

function ProtocoloAbas() {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const router = useRouter()
  const tabAtual = searchParams.get('tab') ?? 'protocolo'

  const mudarAba = (param: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (param === 'protocolo') {
      params.delete('tab')
    } else {
      params.set('tab', param)
    }
    const qs = params.toString()
    router.replace(qs ? pathname + '?' + qs : pathname)
    try { sessionStorage.setItem('protocolo-aba', param) } catch {}
  }

  return (
    <div className="flex items-center gap-1 rounded-md p-1 theme-toggle">
      {PROTOCOLO_ABAS.map(({ param, label }) => (
        <button
          key={param}
          onClick={() => mudarAba(param)}
          className={`px-3 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
            tabAtual === param ? 'theme-toggle-btn-active' : 'theme-toggle-btn-inactive'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

export default function Header() {
  const { vista, setVista, progStats, tema, setTema, fonteTabela, setFonteTabela, setFiltroNumOrdem, selectedRecurso, setSelectedRecurso } = useRecurso()
  const { usuario, logado, sair } = useAuth()
  const [loginAberto, setLoginAberto] = useState(false)
  const [menuAberto, setMenuAberto] = useState(false)
  const [menuMobile, setMenuMobile] = useState(false)
  const [trocarSenhaAberto, setTrocarSenhaAberto] = useState(false)
  const router = useRouter()
  const pathname = usePathname()
  const naImagens = pathname.startsWith('/imagem')
  const abaImagem: 'PA' | 'CM' = pathname.endsWith('/cm') ? 'CM' : 'PA'
  const nasFichas = pathname === '/protocolo' || pathname.startsWith('/protocolo/')
  const naRecurso = !!selectedRecurso && !naImagens && !nasFichas
  const recursoAtual = selectedRecurso ?? null
  const ehAdmin = usuario?.perfil === 'ADMIN'
  const podeVerImagens = ehAdmin || usuario?.perfil === 'IMAGENS'
  const podeVerFichas = ehAdmin || usuario?.perfil === 'PROTOCOLOS'
  const podeVoltar = pathname !== '/' || !!selectedRecurso
  const mostrarVista = naRecurso

  const voltarVisaoGeral = () => {
    setFiltroNumOrdem('')
    setSelectedRecurso(null)
    router.push('/')
  }

  return (
    <header className="flex items-stretch border-b theme-header">

      <button
        onClick={voltarVisaoGeral}
        title="Voltar à visão geral"
        className="w-auto md:w-56 shrink-0 flex items-center justify-center gap-2 px-4 py-4 cursor-pointer transition-colors theme-header-btn"
      >
        {podeVoltar && (
          <span className="theme-text-secondary"><BackIcon /></span>
        )}
        <span className="theme-text-secondary"><LogoIcon /></span>
        <span className="text-sm font-semibold uppercase tracking-widest theme-text-secondary">
          Programação
        </span>
      </button>

      <div className="flex-1 hidden md:flex items-center gap-3 px-6">
        {naImagens ? (
          <>
            <h1 className="text-lg font-semibold theme-text-primary">Imagens</h1>
            <div className="flex items-center gap-1 rounded-md p-1 theme-toggle">
              {(['PA', 'CM'] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => router.push(`/imagem/${v.toLowerCase()}`)}
                  className={`px-3 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                    abaImagem === v ? 'theme-toggle-btn-active' : 'theme-toggle-btn-inactive'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </>
        ) : nasFichas ? (
          <>
            <h1 className="text-lg font-semibold theme-text-primary">Protocolos</h1>
            {pathname === '/protocolo' && (
              <Suspense>
                <ProtocoloAbas />
              </Suspense>
            )}
          </>
        ) : naRecurso ? (
          <>
            <h1 className="text-lg font-semibold theme-text-primary">{recursoAtual}</h1>

            {progStats.loading && (
              <span className="text-xs animate-pulse theme-text-secondary">Carregando...</span>
            )}
            {!progStats.loading && progStats.total > 0 && (
              <span className="text-xs theme-text-secondary">{progStats.total} registro(s)</span>
            )}
            {progStats.error && (
              <span className="text-red-400 text-xs">Erro: {progStats.error}</span>
            )}
          </>
        ) : (
          <span className="text-sm theme-text-muted">
            Visão geral — selecione um recurso para ver a programação
          </span>
        )}
      </div>

      <div className="hidden md:flex items-center gap-2 px-4">
        {mostrarVista && (
          <div className="flex items-center gap-1 rounded-md p-1 theme-toggle">
            {VISTAS.map(({ value, label }) => (
              <button
                key={value}
                onClick={() => setVista(value)}
                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                  vista === value ? 'theme-toggle-btn-active' : 'theme-toggle-btn-inactive'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center gap-1 rounded-md p-1 theme-toggle">
          <button
            onClick={() => setFonteTabela(fonteTabela - 1)}
            disabled={fonteTabela <= 0}
            title="Diminuir fonte da tabela"
            className="px-2 py-1 rounded text-xs transition-colors flex items-center justify-center cursor-pointer theme-toggle-icon-inactive disabled:opacity-40 disabled:cursor-not-allowed"
          >
            A−
          </button>
          <button
            onClick={() => setFonteTabela(fonteTabela + 1)}
            disabled={fonteTabela >= FONTES_TABELA.length - 1}
            title="Aumentar fonte da tabela"
            className="px-2 py-1 rounded text-xs transition-colors flex items-center justify-center cursor-pointer theme-toggle-icon-inactive disabled:opacity-40 disabled:cursor-not-allowed"
          >
            A+
          </button>
        </div>

        <div className="flex items-center gap-1 rounded-md p-1 theme-toggle">
          {TEMAS.map(({ value, icon }) => (
            <button
              key={value}
              onClick={() => setTema(value)}
              className={`px-2 py-1 rounded text-xs transition-colors flex items-center justify-center ${
                tema === value ? 'theme-toggle-icon-active' : 'theme-toggle-icon-inactive'
              }`}
            >
              {icon}
            </button>
          ))}
        </div>

        {logado ? (
          <div className="relative">
            <button
              onClick={() => setMenuAberto((o) => !o)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer theme-toggle theme-text-secondary"
            >
              <UserIcon />
              {usuario?.nome ?? usuario?.login}
              <ChevronDown />
            </button>

            {menuAberto && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuAberto(false)} />
                <div className="absolute right-0 mt-1 w-48 z-50 rounded-md shadow-lg overflow-hidden theme-modal">
                  <div className="px-3 py-2 border-b theme-border-table">
                    <div className="text-xs font-medium theme-text-primary">{usuario?.nome}</div>
                    <div className="text-xs theme-text-muted">{usuario?.login} · {usuario?.perfil}</div>
                  </div>
                  {podeVerImagens && (
                    <button
                      onClick={() => { setMenuAberto(false); router.push('/imagem/pa') }}
                      className="w-full text-left px-3 py-2 text-xs transition-colors cursor-pointer theme-text-secondary theme-header-btn"
                    >
                      Imagens
                    </button>
                  )}
                  {podeVerFichas && (
                    <button
                      onClick={() => { setMenuAberto(false); router.push('/protocolo') }}
                      className="w-full text-left px-3 py-2 text-xs transition-colors cursor-pointer theme-text-secondary theme-header-btn"
                    >
                      Protocolos
                    </button>
                  )}
                  {ehAdmin && (
                    <button
                      onClick={() => { setMenuAberto(false); router.push('/admin') }}
                      className="w-full text-left px-3 py-2 text-xs transition-colors cursor-pointer theme-text-secondary theme-header-btn"
                    >
                      Usuários
                    </button>
                  )}
                  {!IS_DEMO && (
                    <>
                      <button
                        onClick={() => { setMenuAberto(false); setTrocarSenhaAberto(true) }}
                        className="w-full text-left px-3 py-2 text-xs transition-colors cursor-pointer theme-text-secondary theme-header-btn"
                      >
                        Trocar senha
                      </button>
                      <button
                        onClick={() => { setMenuAberto(false); sair(); router.push('/') }}
                        className="w-full flex items-center gap-2 text-left px-3 py-2 text-xs transition-colors cursor-pointer text-red-500 theme-header-btn border-t theme-border-table"
                      >
                        <LogoutIcon />
                        Sair
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        ) : (
          <button
            onClick={() => setLoginAberto(true)}
            title="Entrar"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer theme-toggle theme-text-secondary"
          >
            <UserIcon />
            Entrar
          </button>
        )}
      </div>

      {/* Mobile: botão de menu (o restante dos controles vai para o drawer) */}
      <button
        onClick={() => setMenuMobile(true)}
        title="Menu"
        className="md:hidden ml-auto flex items-center px-4 cursor-pointer theme-text-secondary theme-header-btn"
      >
        <MenuIcon />
      </button>

      {menuMobile && (
        <div className="md:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 theme-modal-overlay" onClick={() => setMenuMobile(false)} />
          <div className="absolute right-0 top-0 h-full w-64 flex flex-col shadow-xl theme-modal">
            <div className="flex items-center justify-between px-4 py-3 border-b theme-border-table">
              <span className="text-sm font-semibold theme-text-primary">Menu</span>
              <button
                onClick={() => setMenuMobile(false)}
                title="Fechar"
                className="p-1 rounded cursor-pointer theme-text-muted theme-header-btn"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-5">
              {mostrarVista && (
                <div>
                  <p className="text-xs uppercase tracking-widest theme-text-muted mb-2">Visão</p>
                  <div className="flex items-center gap-1 rounded-md p-1 theme-toggle">
                    {VISTAS.map(({ value, label }) => (
                      <button
                        key={value}
                        onClick={() => setVista(value)}
                        className={`flex-1 px-3 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                          vista === value ? 'theme-toggle-btn-active' : 'theme-toggle-btn-inactive'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="text-xs uppercase tracking-widest theme-text-muted mb-2">Fonte da tabela</p>
                <div className="flex items-center gap-1 rounded-md p-1 theme-toggle w-max">
                  <button
                    onClick={() => setFonteTabela(fonteTabela - 1)}
                    disabled={fonteTabela <= 0}
                    className="px-3 py-1 rounded text-xs cursor-pointer theme-toggle-icon-inactive disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    A−
                  </button>
                  <button
                    onClick={() => setFonteTabela(fonteTabela + 1)}
                    disabled={fonteTabela >= FONTES_TABELA.length - 1}
                    className="px-3 py-1 rounded text-xs cursor-pointer theme-toggle-icon-inactive disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    A+
                  </button>
                </div>
              </div>

              <div>
                <p className="text-xs uppercase tracking-widest theme-text-muted mb-2">Tema</p>
                <div className="flex items-center gap-1 rounded-md p-1 theme-toggle w-max">
                  {TEMAS.map(({ value, icon }) => (
                    <button
                      key={value}
                      onClick={() => setTema(value)}
                      className={`px-3 py-1 rounded text-xs flex items-center justify-center cursor-pointer ${
                        tema === value ? 'theme-toggle-icon-active' : 'theme-toggle-icon-inactive'
                      }`}
                    >
                      {icon}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-auto border-t theme-border-table pt-4">
                {logado ? (
                  <>
                    <div className="mb-2">
                      <div className="text-xs font-medium theme-text-primary">{usuario?.nome}</div>
                      <div className="text-xs theme-text-muted">{usuario?.login} · {usuario?.perfil}</div>
                    </div>
                    {podeVerImagens && (
                      <button
                        onClick={() => { setMenuMobile(false); router.push('/imagem/pa') }}
                        className="w-full text-left px-2 py-2 text-xs rounded cursor-pointer theme-text-secondary theme-header-btn"
                      >
                        Imagens
                      </button>
                    )}
                    {podeVerFichas && (
                      <button
                        onClick={() => { setMenuMobile(false); router.push('/protocolo') }}
                        className="w-full text-left px-2 py-2 text-xs rounded cursor-pointer theme-text-secondary theme-header-btn"
                      >
                        Protocolos
                      </button>
                    )}
                    {ehAdmin && (
                      <button
                        onClick={() => { setMenuMobile(false); router.push('/admin') }}
                        className="w-full text-left px-2 py-2 text-xs rounded cursor-pointer theme-text-secondary theme-header-btn"
                      >
                        Usuários
                      </button>
                    )}
                    {!IS_DEMO && (
                      <>
                        <button
                          onClick={() => { setMenuMobile(false); setTrocarSenhaAberto(true) }}
                          className="w-full text-left px-2 py-2 text-xs rounded cursor-pointer theme-text-secondary theme-header-btn"
                        >
                          Trocar senha
                        </button>
                        <button
                          onClick={() => { setMenuMobile(false); sair(); router.push('/') }}
                          className="w-full flex items-center gap-2 text-left px-2 py-2 text-xs rounded cursor-pointer text-red-500 theme-header-btn"
                        >
                          <LogoutIcon />
                          Sair
                        </button>
                      </>
                    )}
                  </>
                ) : (
                  <button
                    onClick={() => { setMenuMobile(false); setLoginAberto(true) }}
                    className="w-full flex items-center gap-2 px-2 py-2 text-xs rounded cursor-pointer theme-text-secondary theme-header-btn"
                  >
                    <UserIcon />
                    Entrar
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {loginAberto && <LoginModal onClose={() => setLoginAberto(false)} />}
      {trocarSenhaAberto && usuario && (
        <TrocarSenhaModal usuario={usuario} onClose={() => setTrocarSenhaAberto(false)} />
      )}

    </header>
  )
}
