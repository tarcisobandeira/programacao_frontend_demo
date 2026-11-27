/**
 * Formata string ISO para DD/MM/YYYY HH:mm (pt-BR). Retorna null se ausente ou inválida.
 */
import moment from 'moment'

export function fmtData(d?: string | null): string | null {
  if (!d) return null
  const m = moment(String(d), moment.ISO_8601, true)
  return m.isValid() ? m.format('DD/MM/YYYY HH:mm') : String(d)
}

/** Retorna timestamp local no formato ISO sem offset (YYYY-MM-DDTHH:mm:ss). */
export function localISOString(): string {
  const now = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}T${p(now.getHours())}:${p(now.getMinutes())}:${p(now.getSeconds())}`
}
