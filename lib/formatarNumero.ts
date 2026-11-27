/**
 * Formatação padrão dos campos numéricos: pt-BR, separador de milhar e, por
 * padrão, 2 casas decimais (ex.: 1500 -> "1.500,00"). `casas` permite exceções
 * por coluna (ex.: 0 para valores inteiros como o cilindro).
 */
export function formatarNumero(n: number, casas = 2): string {
  return n.toLocaleString('pt-BR', {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  })
}
