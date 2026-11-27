export interface Protocolo {
  id: number
  nome: string | null
  codRecurso: string | null
  codAtiv: string | null
  corpo: string | null       // JSON com grupos + valores
  criadoPor: string | null
  criadoEm: string | null
  alteradoPor: string | null
  alteradoEm: string | null
}
