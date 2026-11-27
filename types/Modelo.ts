export interface Modelo {
  id: number
  nome: string | null
  corpo: string | null       // JSON com colunas + linhas-padrão
  criadoPor: string | null
  criadoEm: string | null
  alteradoPor: string | null
  alteradoEm: string | null
  ativo: number | null
}
