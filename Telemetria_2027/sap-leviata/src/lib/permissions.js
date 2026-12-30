/**
 * Regras de visibilidade e permissão do Portal Leviatã.
 * Na versão com API, essas mesmas checagens rodam no servidor e no PostgreSQL (RLS).
 */

export function isDesenvolvedor(usuario) {
  return usuario?.cargo === 'Desenvolvedor';
}

export function isCapitao(usuario) {
  return usuario?.cargo === 'Capitão';
}

export function hasGlobalAccess(usuario) {
  return isCapitao(usuario) || isDesenvolvedor(usuario);
}

export function isDiretoria(usuario) {
  return usuario?.cargo === 'Gerente' || usuario?.cargo === 'Líder' || isDesenvolvedor(usuario);
}

export function isGestaoSetor(usuario) {
  return usuario?.cargo === 'Líder' || usuario?.cargo === 'Gerente' || isDesenvolvedor(usuario);
}

export function podeGerenciarMembros(usuario) {
  return isGestaoSetor(usuario) || hasGlobalAccess(usuario);
}

export function podeGerenciarDiretoria(usuario) {
  return isDiretoria(usuario) || isCapitao(usuario);
}

export function podeAcessarRota(usuario, rota) {
  if (!usuario) return false;
  if (isDesenvolvedor(usuario)) return true;
  if (rota === 'membros') return isDiretoria(usuario) || isCapitao(usuario);
  if (rota === 'diretoria') return podeGerenciarDiretoria(usuario);
  if (rota === 'projeto') return isCapitao(usuario);
  return true;
}

export function podeVerRegistro(usuario, registro) {
  if (!usuario || !registro) return false;

  // Capitão e Desenvolvedor consultam registros de todos os setores
  if (hasGlobalAccess(usuario)) return true;

  // Datas acadêmicas da UEA ou avisos globais
  if (registro.visibilidade === 'equipe') return true;

  // Atividade compartilhada com outros setores (ex.: Elétrica + Mecânica)
  if (
    Array.isArray(registro.setoresCompartilhados) &&
    registro.setoresCompartilhados.includes(usuario.setorId)
  ) {
    return true;
  }

  // Reunião intersetorial na qual o usuário foi convidado
  if (
    registro.tipo === 'reuniao' &&
    Array.isArray(registro.participantes) &&
    registro.participantes.includes(usuario.id)
  ) {
    return true;
  }

  // Limite estrito de setor
  if (registro.setorId !== usuario.setorId) return false;

  // Registro compartilhado com todo o setor
  if (registro.visibilidade === 'setor') return true;

  // Registro exclusivo de um subsetor
  if (registro.visibilidade === 'subsetor') {
    if (!registro.subsetor) return true;
    return registro.subsetor === usuario.subsetor;
  }

  return true;
}

export function podeVerEntregaCompartilhada(usuario, entrega) {
  if (!usuario || !entrega) return false;
  if (hasGlobalAccess(usuario)) return true;
  return Array.isArray(entrega.setoresEnvolvidos)
    ? entrega.setoresEnvolvidos.includes(usuario.setorId)
    : false;
}

export function podeEditarEtapaEntrega(usuario, etapa, entrega = null) {
  if (!usuario || !etapa) return false;
  if (hasGlobalAccess(usuario)) return true;
  if (etapa.setorResponsavel === 'ambos') {
    const envolvidos = Array.isArray(entrega?.setoresEnvolvidos) && entrega.setoresEnvolvidos.length > 0
      ? entrega.setoresEnvolvidos
      : ['mecanica-naval', 'eletrica'];
    return envolvidos.includes(usuario.setorId);
  }
  return usuario.setorId === etapa.setorResponsavel;
}

export function podeGerenciarEntregaCompartilhada(usuario) {
  return hasGlobalAccess(usuario) || isGestaoSetor(usuario);
}

export function podeCriarAtividade(usuario) {
  return isGestaoSetor(usuario) || hasGlobalAccess(usuario);
}

export function podeGerenciarAtividade(usuario, atividade) {
  if (!usuario || !atividade) return false;
  if (hasGlobalAccess(usuario)) return true;
  if (!isGestaoSetor(usuario)) return false;
  return (
    atividade.setorId === usuario.setorId ||
    (Array.isArray(atividade.setoresCompartilhados) &&
      atividade.setoresCompartilhados.includes(usuario.setorId))
  );
}

export function podeExcluirAtividade(usuario, atividade) {
  if (!usuario || !atividade) return false;
  return hasGlobalAccess(usuario) || (isGestaoSetor(usuario) && atividade.setorId === usuario.setorId);
}

export function podeAlterarPrazoAtividade(usuario, atividade) {
  if (!usuario || !atividade) return false;
  if (hasGlobalAccess(usuario)) return true;
  return isGestaoSetor(usuario) && atividade.setorId === usuario.setorId;
}

export function podePublicarAta(usuario) {
  return isGestaoSetor(usuario);
}

export function podeValidarAtaFinanceiro(usuario) {
  if (isDesenvolvedor(usuario)) return true;
  return usuario?.setorId === 'gestao' && usuario?.subsetor === 'Financeiro';
}

export function podeValidarAtaCapitao(usuario) {
  return hasGlobalAccess(usuario);
}

export function ataRequerValidacao(ata) {
  return ata?.tipo === 'compra';
}

export function podeVerAta(usuario, ata) {
  if (!usuario || !ata) return false;
  return podeVerRegistro(usuario, ata) || (ataRequerValidacao(ata) && podeValidarAtaFinanceiro(usuario));
}

export function podeAprovarCompra(usuario, compra) {
  if (isDesenvolvedor(usuario)) return Boolean(compra);
  if (!usuario?.permissoes?.aprovarCompra) return false;
  if (!compra) return false;
  return compra.setorId === usuario.setorId;
}

export function podeRegistrarRecebimento(usuario, compra) {
  if (isDesenvolvedor(usuario)) return Boolean(compra);
  if (!usuario?.permissoes?.registrarRecebimento) return false;
  if (!compra) return false;
  return podeVerRegistro(usuario, compra);
}
