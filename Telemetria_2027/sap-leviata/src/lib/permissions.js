/**
 * Regras de visibilidade e permissão do protótipo.
 * Na versão com API, essas mesmas checagens devem rodar no servidor.
 */

export function isDiretoria(usuario) {
  return usuario?.cargo === 'Gerente' || usuario?.cargo === 'Líder';
}

export function isCapitao(usuario) {
  return usuario?.cargo === 'Capitão';
}

export function isGestaoSetor(usuario) {
  return usuario?.cargo === 'Líder' || usuario?.cargo === 'Gerente';
}

export function podeGerenciarMembros(usuario) {
  return isGestaoSetor(usuario);
}

export function podeGerenciarDiretoria(usuario) {
  return isDiretoria(usuario);
}

export function podeAcessarRota(usuario, rota) {
  if (!usuario) return false;
  if (rota === 'membros' || rota === 'diretoria') return isDiretoria(usuario);
  if (rota === 'projeto') return isCapitao(usuario);
  return true;
}

export function podeVerRegistro(usuario, registro) {
  if (!usuario || !registro) return false;

  // Capitão consulta atividades, atas e registros detalhados de todos os setores
  if (isCapitao(usuario)) return true;

  // Datas acadêmicas da UEA ou avisos globais
  if (registro.visibilidade === 'equipe') return true;

  // Limite estrito de setor
  if (registro.setorId !== usuario.setorId) return false;

  // Registro compartilhado com todo o setor
  if (registro.visibilidade === 'setor') return true;

  // Registro exclusivo de um subsetor
  if (registro.visibilidade === 'subsetor') {
    return registro.subsetor === usuario.subsetor;
  }

  return true;
}

export function podeVerEntregaCompartilhada(usuario, entrega) {
  if (!usuario || !entrega) return false;
  if (isCapitao(usuario)) return true;
  return Array.isArray(entrega.setoresEnvolvidos)
    ? entrega.setoresEnvolvidos.includes(usuario.setorId)
    : false;
}

export function podeEditarEtapaEntrega(usuario, etapa) {
  if (!usuario || !etapa) return false;
  if (etapa.setorResponsavel === 'ambos') {
    return usuario.setorId === 'mecanica-naval' || usuario.setorId === 'eletrica';
  }
  return usuario.setorId === etapa.setorResponsavel;
}

export function podeCriarAtividade(usuario) {
  return isGestaoSetor(usuario) || isCapitao(usuario);
}

export function podeGerenciarAtividade(usuario, atividade) {
  if (!usuario || !atividade) return false;
  if (!isGestaoSetor(usuario)) return false;
  return atividade.setorId === usuario.setorId;
}

export function podeAlterarPrazoAtividade(usuario, atividade) {
  if (!usuario || !atividade) return false;
  if (isCapitao(usuario)) return true;
  return isGestaoSetor(usuario) && atividade.setorId === usuario.setorId;
}

export function podePublicarAta(usuario) {
  return isGestaoSetor(usuario);
}

export function podeValidarAtaFinanceiro(usuario) {
  return usuario?.setorId === 'gestao' && usuario?.subsetor === 'Financeiro';
}

export function podeValidarAtaCapitao(usuario) {
  return isCapitao(usuario);
}

export function podeAprovarCompra(usuario, compra) {
  if (!usuario?.permissoes?.aprovarCompra) return false;
  if (!compra) return false;
  return compra.setorId === usuario.setorId;
}

export function podeRegistrarRecebimento(usuario, compra) {
  if (!usuario?.permissoes?.registrarRecebimento) return false;
  if (!compra) return false;
  return podeVerRegistro(usuario, compra);
}
