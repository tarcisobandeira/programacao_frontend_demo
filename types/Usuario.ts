export interface Usuario {
  id: number;
  login: string;
  senhaHash?: string;  // enviado no cadastro (senha crua, o back faz o encode); NÃO retorna nas respostas
  nome: string;
  perfil: string;
  ativo: number;       // 1 = ativo, 0 = inativo
  criadoEm?: string;   // LocalDateTime -> ISO string (retorno)
}
