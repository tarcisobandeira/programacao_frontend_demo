export interface LogUpdate {
  idLog: number;
  tabela: string;
  coluna: string;
  numOrdem: string;
  recurso: string;
  valorAnterior: string; // LocalDateTime -> ISO string
  valorNovo: string;     // LocalDateTime -> ISO string
  dataHora: string;      // LocalDateTime -> ISO string
}
