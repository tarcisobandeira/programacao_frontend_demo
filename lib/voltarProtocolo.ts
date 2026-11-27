/** Retorna a URL de volta para /protocolo restaurando a aba ativa salva em sessionStorage. */
export function voltarProtocolo(): string {
  try {
    const tab = sessionStorage.getItem('protocolo-aba')
    if (tab && tab !== 'protocolo') return `/protocolo?tab=${tab}`
  } catch { /* storage inacessível */ }
  return '/protocolo'
}
