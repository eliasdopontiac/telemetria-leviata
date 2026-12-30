export type Cargo = 'Membro' | 'Líder' | 'Gerente' | 'Capitão' | 'Desenvolvedor';

export interface SessionUser {
  id: string;
  nome: string;
  email: string | null;
  iniciais: string;
  dataNascimento: string | null;
  setorId: string;
  setor: string;
  subsetor: string;
  cargo: Cargo;
  ativo: boolean;
  permissoes: Record<string, boolean>;
}

export interface AtividadeScope {
  setorId: string;
  subsetor: string;
  visibilidade: 'setor' | 'subsetor';
  setoresCompartilhados: string[];
}

export function isCapitao(user: SessionUser): boolean {
  return user.cargo === 'Capitão';
}

export function isDesenvolvedor(user: SessionUser): boolean {
  return user.cargo === 'Desenvolvedor';
}

export function hasGlobalAccess(user: SessionUser): boolean {
  return isCapitao(user) || isDesenvolvedor(user);
}

export function isGestaoSetor(user: SessionUser): boolean {
  return user.cargo === 'Líder' || user.cargo === 'Gerente' || isDesenvolvedor(user);
}

export function podeVerAtividade(user: SessionUser, at: AtividadeScope): boolean {
  if (hasGlobalAccess(user)) return true;
  if (at.setoresCompartilhados.includes(user.setorId)) return true;
  if (at.setorId !== user.setorId) return false;
  if (at.visibilidade === 'setor') return true;
  if (!at.subsetor) return true;
  return at.subsetor === user.subsetor;
}

export function podeCriarAtividade(user: SessionUser, setorId: string): boolean {
  if (hasGlobalAccess(user)) return true;
  return isGestaoSetor(user) && user.setorId === setorId;
}

export function podeGerenciarAtividade(user: SessionUser, at: AtividadeScope): boolean {
  if (hasGlobalAccess(user)) return true;
  if (!isGestaoSetor(user)) return false;
  return at.setorId === user.setorId || at.setoresCompartilhados.includes(user.setorId);
}

export function podeAlterarPrazoAtividade(user: SessionUser, at: AtividadeScope): boolean {
  if (hasGlobalAccess(user)) return true;
  return isGestaoSetor(user) && at.setorId === user.setorId;
}

export function podeExcluirAtividade(user: SessionUser, at: AtividadeScope): boolean {
  if (hasGlobalAccess(user)) return true;
  return isGestaoSetor(user) && at.setorId === user.setorId;
}
