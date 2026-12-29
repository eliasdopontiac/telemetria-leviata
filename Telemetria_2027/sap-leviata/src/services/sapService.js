import { DEMO_TODAY, getSetorById, INITIAL_STATE, PERFIS_DEMO, SETORES_OFICIAIS } from '../data/mockData';
import {
  podeAlterarPrazoAtividade,
  podeAprovarCompra,
  podeEditarEtapaEntrega,
  podeGerenciarAtividade,
  podeGerenciarDiretoria,
  podeGerenciarMembros,
  podeValidarAtaCapitao,
  podeValidarAtaFinanceiro,
  podeVerEntregaCompartilhada,
  podeVerRegistro
} from '../lib/permissions';

const STORAGE_KEY = 'sap_leviata_demo_v7';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function normalizeState(raw) {
  const base = clone(INITIAL_STATE);
  if (!raw || typeof raw !== 'object') return base;
  return {
    ...base,
    ...raw,
    membros: Array.isArray(raw.membros) && raw.membros.length > 0 ? raw.membros : base.membros,
    excecoesDisponibilidade: Array.isArray(raw.excecoesDisponibilidade)
      ? raw.excecoesDisponibilidade
      : base.excecoesDisponibilidade,
    estoque: Array.isArray(raw.estoque) ? raw.estoque.map((item) => ({
      ...item,
      reservas: Array.isArray(item.reservas) ? item.reservas : []
    })) : base.estoque,
    movimentacoesEstoque: Array.isArray(raw.movimentacoesEstoque) ? raw.movimentacoesEstoque : base.movimentacoesEstoque,
    avisos: Array.isArray(raw.avisos) ? raw.avisos : base.avisos,
    nextOrdemNum: raw.nextOrdemNum || base.nextOrdemNum,
    nextTransferNum: raw.nextTransferNum || base.nextTransferNum
  };
}

function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return normalizeState(null);
    const parsed = JSON.parse(raw);
    return normalizeState(parsed);
  } catch {
    return normalizeState(null);
  }
}

function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignora falha de storage
  }
  return clone(state);
}

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function todayIso() {
  return DEMO_TODAY;
}

function pad3(n) {
  return String(n).padStart(3, '0');
}

function iniciaisDe(nome) {
  return (nome || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'MB';
}

function permissoesPorCargo(cargo, subsetor) {
  if (cargo === 'Capitão') {
    return { criarAtividade: true, publicarAta: true, aprovarCompra: false, registrarRecebimento: false };
  }
  if (cargo === 'Líder') {
    return { criarAtividade: true, publicarAta: true, aprovarCompra: true, registrarRecebimento: true };
  }
  if (cargo === 'Gerente') {
    return {
      criarAtividade: true,
      publicarAta: true,
      aprovarCompra: subsetor === 'Financeiro',
      registrarRecebimento: true
    };
  }
  return { criarAtividade: false, publicarAta: false, aprovarCompra: false, registrarRecebimento: true };
}

function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart <= bEnd && bStart <= aEnd;
}

function pushAviso(state, { titulo, detalhe, setorId, targetView, targetId }) {
  if (!Array.isArray(state.avisos)) state.avisos = [];
  state.avisos.unshift({
    id: uid('av'),
    titulo,
    detalhe,
    data: todayIso(),
    setorId: setorId || null,
    targetView: targetView || null,
    targetId: targetId || null,
    lido: false
  });
}

// Simula latência curta para preparar estados de carregamento/evitar clique duplo na UI
function asAsync(fn) {
  return (...args) =>
    new Promise((resolve, reject) => {
      try {
        const result = fn(...args);
        setTimeout(() => resolve(result), 90);
      } catch (err) {
        reject(err);
      }
    });
}

export function obterEstadoPortal() {
  return loadState();
}

export function listarMembrosAtivos(state, setorId = null) {
  const todos = Array.isArray(state?.membros) ? state.membros : PERFIS_DEMO;
  return todos.filter((m) => {
    if (m.ativo === false) return false;
    if (setorId && m.setorId !== setorId) return false;
    return true;
  });
}

export function filtrarDadosVisiveis(state, usuario) {
  const atividades = state.atividades.filter((r) => podeVerRegistro(usuario, r));
  const eventos = state.eventos
    .filter((r) => podeVerRegistro(usuario, r))
    .sort((a, b) => a.inicio.localeCompare(b.inicio));
  const atas = state.atas.filter((r) => podeVerRegistro(usuario, r));
  const compras = state.compras.filter((r) => podeVerRegistro(usuario, r));
  const entregasCompartilhadas = (state.entregasCompartilhadas || []).filter((e) =>
    podeVerEntregaCompartilhada(usuario, e)
  );
  const estoque = (state.estoque || []).filter((item) =>
    usuario.cargo === 'Capitão' ? true : item.setorId === usuario.setorId
  );
  const movimentacoesEstoque = (state.movimentacoesEstoque || []).filter((m) =>
    usuario.cargo === 'Capitão'
      ? true
      : m.setorId === usuario.setorId || m.destinoSetorId === usuario.setorId
  );
  const avisos = (state.avisos || []).filter((av) =>
    usuario.cargo === 'Capitão' ? true : av.setorId === usuario.setorId
  );

  return { atividades, eventos, atas, compras, entregasCompartilhadas, estoque, movimentacoesEstoque, avisos };
}

export function listarConflitosCalendario(eventosVisiveis) {
  const academicos = eventosVisiveis.filter((e) => e.tipo === 'academico');
  const testes = eventosVisiveis.filter((e) => e.tipo === 'teste' && !e.cancelada);
  const conflitos = [];
  for (const teste of testes) {
    for (const acad of academicos) {
      if (rangesOverlap(teste.inicio, teste.fim, acad.inicio, acad.fim)) {
        conflitos.push({ id: `${teste.id}__${acad.id}`, teste, academico: acad });
      }
    }
  }
  return conflitos;
}

export function avaliarRiscoMarco(marco, state) {
  if (!marco.entregaVinculadaId) {
    return { emRisco: false, motivo: null, etapaCritica: null };
  }
  const entrega = state.entregasCompartilhadas.find((e) => e.id === marco.entregaVinculadaId);
  if (!entrega) return { emRisco: false, motivo: null, etapaCritica: null };

  const fabricacao = entrega.etapas.find((et) => et.id === 'etp-4');
  const montagem = entrega.etapas.find((et) => et.id === 'etp-5');

  if (fabricacao && fabricacao.status !== 'concluida' && fabricacao.fim > '2027-01-17') {
    return {
      emRisco: true,
      motivo: `Fabricação prevista para ${fabricacao.fim} compromete a montagem antes de ${marco.data}.`,
      etapaCritica: fabricacao
    };
  }
  if (montagem && montagem.status !== 'concluida' && montagem.fim >= marco.data) {
    return {
      emRisco: true,
      motivo: `Montagem termina em ${montagem.fim}, sem folga para o marco em ${marco.data}.`,
      etapaCritica: montagem
    };
  }
  return { emRisco: false, motivo: null, etapaCritica: null };
}

export function obterResumoProjetoCapitao(state) {
  const setores = SETORES_OFICIAIS.map((setor) => {
    const ats = state.atividades.filter((a) => a.setorId === setor.id);
    const emAndamento = ats.filter((a) => a.status === 'em_andamento').length;
    const concluidas = ats.filter((a) => a.status === 'concluida').length;
    const bloqueadas = ats.filter((a) => a.status === 'aguardando_material').length;
    const atrasadas = ats.filter((a) => a.prazo && a.prazo < DEMO_TODAY && a.status !== 'concluida').length;

    const subsetores = setor.subsetores.map((sub) => {
      const subAts = ats.filter((a) => a.subsetor === sub);
      return {
        nome: sub,
        total: subAts.length,
        emAndamento: subAts.filter((a) => a.status === 'em_andamento').length,
        concluidas: subAts.filter((a) => a.status === 'concluida').length,
        bloqueadas: subAts.filter((a) => a.status === 'aguardando_material').length
      };
    });

    return {
      id: setor.id,
      nome: setor.nome,
      total: ats.length,
      emAndamento,
      concluidas,
      bloqueadas,
      atrasadas,
      subsetores
    };
  });

  const marcos = state.marcos.map((m) => ({
    ...m,
    risco: avaliarRiscoMarco(m, state)
  }));

  return { setores, marcos };
}

function _atualizarEtapaEntrega(entregaId, etapaId, patch, usuario) {
  const state = loadState();
  const entrega = state.entregasCompartilhadas.find((e) => e.id === entregaId);
  if (!entrega) return state;
  const etapa = entrega.etapas.find((et) => et.id === etapaId);
  if (!etapa || !podeEditarEtapaEntrega(usuario, etapa)) {
    throw new Error('Sem permissão para editar esta etapa.');
  }

  if (patch.status) etapa.status = patch.status;
  if (patch.fim) etapa.fim = patch.fim;

  if (etapa.id === 'etp-4' && etapa.status === 'concluida') {
    const montagem = entrega.etapas.find((et) => et.id === 'etp-5');
    if (montagem && montagem.status === 'bloqueada') {
      montagem.status = 'a_fazer';
    }
  }
  if (etapa.id === 'etp-4' && etapa.status !== 'concluida') {
    const montagem = entrega.etapas.find((et) => et.id === 'etp-5');
    if (montagem && montagem.status !== 'concluida') {
      montagem.status = 'bloqueada';
    }
  }

  return saveState(state);
}

function _criarAtividade(payload, usuario) {
  const state = loadState();
  const setorAlvo = payload.setorId || (usuario.cargo === 'Capitão' ? 'eletrica' : usuario.setorId);
  const elegiveis = listarMembrosAtivos(state, setorAlvo);
  const escolhido = elegiveis.find((m) => m.nome === payload.responsavel || m.id === payload.responsavel);
  if (!escolhido && elegiveis.length > 0) {
    throw new Error('Selecione um membro ativo e elegível do setor como responsável.');
  }

  const nextNum = 24 + state.atividades.length;
  const nova = {
    id: uid('at'),
    codigo: `AT-2027-${pad3(nextNum)}`,
    titulo: payload.titulo.trim(),
    setorId: setorAlvo,
    subsetor: payload.subsetor || escolhido?.subsetor || usuario.subsetor,
    visibilidade: payload.visibilidade || 'setor',
    responsavel: escolhido ? escolhido.nome : usuario.nome,
    responsavelId: escolhido ? escolhido.id : usuario.id,
    inicio: payload.inicio || todayIso(),
    prazo: payload.prazo || '',
    status: payload.status || 'a_fazer',
    ataId: payload.ataId || null,
    descricao: payload.descricao?.trim() || '',
    checklist: [],
    comentarios: [],
    historico: [
      {
        id: uid('hist'),
        autor: `${usuario.nome} (${usuario.cargo})`,
        data: todayIso(),
        descricao: `Atividade criada e atribuída a ${escolhido ? escolhido.nome : usuario.nome}.`
      }
    ]
  };
  state.atividades.unshift(nova);
  pushAviso(state, {
    titulo: `Nova atividade: ${nova.codigo}`,
    detalhe: `${usuario.nome} atribuiu "${nova.titulo}" para ${nova.responsavel}.`,
    setorId: nova.setorId,
    targetView: 'atividades',
    targetId: nova.id
  });
  return { state: saveState(state), atividade: nova };
}

function _atualizarStatusAtividade(atividadeId, novoStatus, usuario) {
  const state = loadState();
  const alvo = state.atividades.find((a) => a.id === atividadeId);
  if (!alvo || !podeGerenciarAtividade(usuario, alvo)) {
    throw new Error('Somente Líder ou Gerente do setor pode alterar o status formal.');
  }
  const anterior = alvo.status;
  alvo.status = novoStatus;
  if (!Array.isArray(alvo.historico)) alvo.historico = [];
  alvo.historico.unshift({
    id: uid('hist'),
    autor: `${usuario.nome} (${usuario.cargo})`,
    data: todayIso(),
    descricao: `Status alterado de ${anterior} para ${novoStatus}.`
  });
  pushAviso(state, {
    titulo: `${alvo.codigo}: ${alvo.titulo}`,
    detalhe: `${usuario.nome} alterou o status para ${novoStatus}.`,
    setorId: alvo.setorId,
    targetView: 'atividades',
    targetId: alvo.id
  });
  return saveState(state);
}

function _criarEvento(payload, usuario) {
  const state = loadState();
  const novo = {
    id: uid('ev'),
    titulo: payload.titulo.trim(),
    tipo: payload.tipo || 'reuniao',
    inicio: payload.inicio,
    fim: payload.fim || payload.inicio,
    setorId: payload.visibilidade === 'equipe' ? null : usuario.setorId,
    subsetor: payload.visibilidade === 'subsetor' ? usuario.subsetor : null,
    visibilidade: payload.visibilidade || 'setor',
    descricao: payload.descricao?.trim() || ''
  };
  state.eventos.push(novo);
  state.eventos.sort((a, b) => a.inicio.localeCompare(b.inicio));
  return saveState(state);
}

function _publicarAta(payload, usuario) {
  const state = loadState();
  const num = state.atas.length + 1;
  const encaminhamentos = (payload.encaminhamentos || [])
    .filter((e) => e.texto && e.texto.trim())
    .map((e) => ({
      id: uid('enc'),
      texto: e.texto.trim(),
      responsavel: e.responsavel || usuario.nome,
      prazo: e.prazo || '',
      subsetor: e.subsetor || usuario.subsetor,
      atividadeId: null
    }));

  const nova = {
    id: uid('ata'),
    codigo: `ATA-2027-${String(num).padStart(2, '0')}`,
    titulo: payload.titulo.trim(),
    data: payload.data || todayIso(),
    setorId: payload.setorId || usuario.setorId,
    subsetor: payload.subsetor || usuario.subsetor,
    visibilidade: payload.visibilidade || 'setor',
    relator: usuario.nome,
    presentes: payload.presentes
      ? payload.presentes
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [usuario.nome],
    pauta: payload.pauta?.trim() || '',
    decisoes: payload.decisoes?.trim() || '',
    validacoes: { financeiro: null, capitao: null },
    encaminhamentos
  };
  state.atas.unshift(nova);
  pushAviso(state, {
    titulo: `${nova.codigo} publicada para validação`,
    detalhe: `${usuario.nome} enviou "${nova.titulo}" aguardando Financeiro e Capitão.`,
    setorId: nova.setorId,
    targetView: 'atas',
    targetId: nova.id
  });
  return { state: saveState(state), ata: nova };
}

function _gerarCartaoDeEncaminhamento(ataId, encaminhamentoId, usuario) {
  const state = loadState();
  const ata = state.atas.find((a) => a.id === ataId);
  if (!ata || !podeVerRegistro(usuario, ata)) return state;
  const enc = ata.encaminhamentos.find((e) => e.id === encaminhamentoId);
  if (!enc || enc.atividadeId) return state;

  const nextNum = 24 + state.atividades.length;
  const atividade = {
    id: uid('at'),
    codigo: `AT-2027-${pad3(nextNum)}`,
    titulo: enc.texto,
    setorId: ata.setorId,
    subsetor: enc.subsetor || ata.subsetor,
    visibilidade: ata.visibilidade,
    responsavel: enc.responsavel || usuario.nome,
    inicio: todayIso(),
    prazo: enc.prazo || '',
    status: 'a_fazer',
    ataId: ata.id,
    descricao: `Encaminhamento gerado a partir de ${ata.codigo} (${ata.titulo}).`,
    checklist: [],
    comentarios: [],
    historico: [
      {
        id: uid('hist'),
        autor: `${usuario.nome} (${usuario.cargo})`,
        data: todayIso(),
        descricao: `Atividade gerada a partir de ${ata.codigo}.`
      }
    ]
  };
  enc.atividadeId = atividade.id;
  state.atividades.unshift(atividade);
  return saveState(state);
}

function _registrarCompraRapida(payload, usuario) {
  const state = loadState();
  const qty = Math.max(1, Number(payload.quantidadeTotal) || 1);
  const val = Number(payload.valorTotal) || 0;
  const nova = {
    id: uid('cmp'),
    ordem: null,
    modalidade: 'rapida',
    item: payload.item.trim(),
    quantidadeTotal: qty,
    quantidadeRecebida: payload.jaRecebido ? qty : 0,
    valorTotal: val,
    responsavel: usuario.nome,
    setorId: usuario.setorId,
    subsetor: usuario.subsetor,
    visibilidade: payload.visibilidade || 'setor',
    atividadeId: payload.atividadeId || null,
    ataId: payload.ataId || null,
    comprovante: payload.comprovante?.trim() || '',
    status: payload.jaRecebido ? 'entregue' : 'em_compra',
    dataRegistro: todayIso(),
    cotacoes: [],
    aprovadoPor: null,
    entregas: payload.jaRecebido
      ? [
          {
            data: todayIso(),
            quantidade: qty,
            recebidoPor: usuario.nome,
            observacao: 'Registro rápido — item já em mãos'
          }
        ]
      : []
  };
  state.compras.unshift(nova);
  return saveState(state);
}

function _registrarCompraFormal(payload, usuario) {
  const state = loadState();
  const qty = Math.max(1, Number(payload.quantidadeTotal) || 1);
  const val = Number(payload.valorTotal) || 0;
  const fornecedor = payload.fornecedor?.trim() || 'Fornecedor a confirmar';
  const cotacoes = [{ fornecedor, valor: val, selecionada: true }];
  if (payload.fornecedorAlt?.trim() && Number(payload.valorAlt) > 0) {
    cotacoes.push({
      fornecedor: payload.fornecedorAlt.trim(),
      valor: Number(payload.valorAlt),
      selecionada: false
    });
  }

  const nova = {
    id: uid('cmp'),
    ordem: null,
    modalidade: 'formal',
    item: payload.item.trim(),
    quantidadeTotal: qty,
    quantidadeRecebida: 0,
    valorTotal: val,
    responsavel: usuario.nome,
    setorId: usuario.setorId,
    subsetor: usuario.subsetor,
    visibilidade: payload.visibilidade || 'setor',
    atividadeId: payload.atividadeId || null,
    ataId: payload.ataId || null,
    comprovante: payload.comprovante?.trim() || '',
    status: 'aguardando_aprovacao',
    dataRegistro: todayIso(),
    cotacoes,
    aprovadoPor: null,
    entregas: []
  };
  state.compras.unshift(nova);
  pushAviso(state, {
    titulo: `Nova solicitação de compra`,
    detalhe: `${usuario.nome} solicitou "${nova.item}" (${qty} un) para aprovação.`,
    setorId: nova.setorId,
    targetView: 'compras',
    targetId: nova.id
  });
  return saveState(state);
}

function _aprovarCompra(compraId, usuario) {
  const state = loadState();
  const cmp = state.compras.find((c) => c.id === compraId);
  if (!cmp || cmp.status !== 'aguardando_aprovacao') return state;
  if (!podeAprovarCompra(usuario, cmp)) {
    throw new Error('Sua conta não tem permissão para aprovar compras neste setor.');
  }

  cmp.aprovadoPor = `${usuario.nome} (${usuario.cargo})`;
  cmp.ordem = `OC-2027-${pad3(state.nextOrdemNum || 1)}`;
  state.nextOrdemNum = (state.nextOrdemNum || 1) + 1;
  cmp.status = 'aprovada';
  pushAviso(state, {
    titulo: `Compra aprovada: ${cmp.ordem}`,
    detalhe: `${usuario.nome} aprovou "${cmp.item}".`,
    setorId: cmp.setorId,
    targetView: 'compras',
    targetId: cmp.id
  });
  return saveState(state);
}

function _registrarRecebimento(compraId, { quantidade, observacao }, usuario) {
  const state = loadState();
  const cmp = state.compras.find((c) => c.id === compraId);
  if (!cmp || !podeVerRegistro(usuario, cmp)) return state;
  const restante = Math.max(0, cmp.quantidadeTotal - cmp.quantidadeRecebida);
  const qtdValida = Math.min(restante, Math.max(1, Number(quantidade) || 0));
  if (qtdValida <= 0) return state;

  cmp.quantidadeRecebida += qtdValida;
  cmp.entregas.push({
    data: todayIso(),
    quantidade: qtdValida,
    recebidoPor: usuario.nome,
    observacao: observacao?.trim() || ''
  });
  cmp.status = cmp.quantidadeRecebida >= cmp.quantidadeTotal ? 'entregue' : 'parcial';
  return saveState(state);
}

function _adicionarEtapaChecklist(atividadeId, texto, usuario) {
  const state = loadState();
  const alvo = state.atividades.find((a) => a.id === atividadeId);
  if (!alvo || !podeVerRegistro(usuario, alvo) || !texto.trim()) return state;
  if (!Array.isArray(alvo.checklist)) alvo.checklist = [];
  alvo.checklist.push({
    id: uid('ck'),
    texto: texto.trim(),
    responsavel: '',
    prazo: '',
    concluida: false,
    concluidaPor: null,
    concluidaEm: null,
    atividadeVinculadaId: null
  });
  return saveState(state);
}

function _renomearEtapaChecklist(atividadeId, etapaId, patch, usuario) {
  const state = loadState();
  const alvo = state.atividades.find((a) => a.id === atividadeId);
  if (!alvo || !podeVerRegistro(usuario, alvo) || !Array.isArray(alvo.checklist)) return state;
  const item = alvo.checklist.find((c) => c.id === etapaId);
  if (!item) return state;
  if (patch.texto !== undefined && patch.texto.trim()) item.texto = patch.texto.trim();
  if (patch.responsavel !== undefined) item.responsavel = patch.responsavel;
  if (patch.prazo !== undefined) item.prazo = patch.prazo;
  return saveState(state);
}

function _promoverEtapaParaAtividade(atividadeId, etapaId, usuario) {
  const state = loadState();
  const alvo = state.atividades.find((a) => a.id === atividadeId);
  if (!alvo || !podeVerRegistro(usuario, alvo) || !Array.isArray(alvo.checklist)) return state;
  const item = alvo.checklist.find((c) => c.id === etapaId);
  if (!item || item.atividadeVinculadaId) return state;

  const nextNum = 24 + state.atividades.length;
  const nova = {
    id: uid('at'),
    codigo: `AT-2027-${pad3(nextNum)}`,
    titulo: item.texto,
    setorId: alvo.setorId,
    subsetor: alvo.subsetor,
    visibilidade: alvo.visibilidade,
    responsavel: item.responsavel || alvo.responsavel,
    inicio: todayIso(),
    prazo: item.prazo || alvo.prazo || '',
    status: 'a_fazer',
    ataId: alvo.ataId || null,
    descricao: `Etapa promovida a partir de ${alvo.codigo} (${alvo.titulo}).`,
    checklist: [],
    comentarios: [],
    historico: [
      {
        id: uid('hist'),
        autor: `${usuario.nome} (${usuario.cargo})`,
        data: todayIso(),
        descricao: `Criada a partir do checklist de ${alvo.codigo}.`
      }
    ]
  };
  item.atividadeVinculadaId = nova.id;
  item.atividadeVinculadaCodigo = nova.codigo;
  state.atividades.unshift(nova);
  return { state: saveState(state), atividade: nova };
}

function _alternarEtapaChecklist(atividadeId, etapaId, usuario) {
  const state = loadState();
  const alvo = state.atividades.find((a) => a.id === atividadeId);
  if (!alvo || !podeVerRegistro(usuario, alvo) || !Array.isArray(alvo.checklist)) return state;
  const item = alvo.checklist.find((c) => c.id === etapaId);
  if (!item) return state;
  item.concluida = !item.concluida;
  item.concluidaPor = item.concluida ? usuario.nome : null;
  item.concluidaEm = item.concluida ? todayIso() : null;
  return saveState(state);
}

function _moverEtapaChecklist(atividadeId, etapaId, direcao, usuario) {
  const state = loadState();
  const alvo = state.atividades.find((a) => a.id === atividadeId);
  if (!alvo || !podeVerRegistro(usuario, alvo) || !Array.isArray(alvo.checklist)) return state;
  const idx = alvo.checklist.findIndex((c) => c.id === etapaId);
  const novoIdx = idx + direcao;
  if (idx < 0 || novoIdx < 0 || novoIdx >= alvo.checklist.length) return state;
  const [removido] = alvo.checklist.splice(idx, 1);
  alvo.checklist.splice(novoIdx, 0, removido);
  return saveState(state);
}

function _removerEtapaChecklist(atividadeId, etapaId, usuario) {
  const state = loadState();
  const alvo = state.atividades.find((a) => a.id === atividadeId);
  if (!alvo || !podeVerRegistro(usuario, alvo) || !Array.isArray(alvo.checklist)) return state;
  alvo.checklist = alvo.checklist.filter((c) => c.id !== etapaId);
  return saveState(state);
}

function _adicionarComentarioAtividade(atividadeId, texto, usuario) {
  const state = loadState();
  const alvo = state.atividades.find((a) => a.id === atividadeId);
  if (!alvo || !podeVerRegistro(usuario, alvo) || !texto.trim()) return state;
  if (!Array.isArray(alvo.comentarios)) alvo.comentarios = [];
  alvo.comentarios.push({
    id: uid('cm'),
    autor: `${usuario.nome} (${usuario.subsetor})`,
    data: todayIso(),
    texto: texto.trim()
  });
  return saveState(state);
}

function _cadastrarItemEstoque(payload, usuario) {
  const state = loadState();
  if (!Array.isArray(state.estoque)) state.estoque = [];
  const novo = {
    id: uid('est'),
    nome: payload.nome.trim(),
    tipo: payload.tipo || 'consumivel',
    categoria: payload.categoria?.trim() || 'Geral',
    setorId: usuario.setorId,
    subsetor: payload.subsetor || usuario.subsetor,
    localizacao: payload.localizacao?.trim() || 'A definir',
    unidade: payload.unidade?.trim() || 'un',
    saldo: Math.max(0, Number(payload.saldo) || 0),
    minimo: Math.max(0, Number(payload.minimo) || 0),
    emprestadoPara: null,
    devolucaoPrevista: null,
    reservas: []
  };
  state.estoque.unshift(novo);
  return saveState(state);
}

function _registrarMovimentacaoEstoque(itemId, payload, usuario) {
  const state = loadState();
  const item = (state.estoque || []).find((i) => i.id === itemId);
  if (!item) return state;
  if (usuario.cargo !== 'Capitão' && item.setorId !== usuario.setorId) {
    throw new Error('Item pertence a outro setor.');
  }
  if (!Array.isArray(item.reservas)) item.reservas = [];

  const qtd = Math.max(1, Number(payload.quantidade) || 1);
  const tipo = payload.tipo;
  let codigoComprovante = null;

  if (tipo === 'entrada') {
    item.saldo += qtd;
  } else if (tipo === 'retirada') {
    const reservado = item.reservas.reduce((acc, r) => acc + (Number(r.quantidade) || 0), 0);
    const disponivel = Math.max(0, item.saldo - reservado);
    if (qtd > disponivel && item.tipo === 'consumivel') {
      throw new Error(`Saldo disponível insuficiente (${disponivel} ${item.unidade} após reservas).`);
    }
    item.saldo = Math.max(0, item.saldo - qtd);
    if (item.tipo === 'reutilizavel') {
      item.emprestadoPara = payload.emprestadoPara?.trim() || usuario.nome;
      item.devolucaoPrevista = payload.devolucaoPrevista || null;
    }
  } else if (tipo === 'devolucao') {
    if (item.tipo === 'reutilizavel') {
      item.saldo = Math.max(1, item.saldo + (item.saldo === 0 ? 1 : 0));
      item.emprestadoPara = null;
      item.devolucaoPrevista = null;
    } else {
      item.saldo += qtd;
    }
  } else if (tipo === 'reserva') {
    const reservado = item.reservas.reduce((acc, r) => acc + (Number(r.quantidade) || 0), 0);
    const disponivel = Math.max(0, item.saldo - reservado);
    if (qtd > disponivel) {
      throw new Error(`Disponível para reserva: apenas ${disponivel} ${item.unidade}.`);
    }
    item.reservas.push({
      id: uid('res'),
      quantidade: qtd,
      atividadeId: payload.atividadeId || null,
      atividadeCodigo: payload.atividadeCodigo || '',
      por: usuario.nome,
      data: todayIso()
    });
  } else if (tipo === 'ajuste') {
    const novoSaldo = Math.max(0, Number(payload.novoSaldo));
    item.saldo = Number.isNaN(novoSaldo) ? item.saldo : novoSaldo;
  } else if (tipo === 'transferencia' && payload.destinoSetorId && payload.destinoSetorId !== item.setorId) {
    const movQtd = Math.min(qtd, item.saldo);
    if (movQtd <= 0) throw new Error('Sem saldo disponível para transferência.');
    codigoComprovante = `TRF-2027-${pad3(state.nextTransferNum || 1)}`;
    state.nextTransferNum = (state.nextTransferNum || 1) + 1;

    item.saldo -= movQtd;
    const destinoExistente = state.estoque.find(
      (i) => i.setorId === payload.destinoSetorId && i.nome.toLowerCase() === item.nome.toLowerCase()
    );
    if (destinoExistente) {
      destinoExistente.saldo += movQtd;
    } else {
      state.estoque.unshift({
        ...clone(item),
        id: uid('est'),
        setorId: payload.destinoSetorId,
        subsetor: getSetorById(payload.destinoSetorId)?.subsetores[0] || 'Geral',
        saldo: movQtd,
        emprestadoPara: null,
        devolucaoPrevista: null,
        reservas: []
      });
    }
  }

  if (!Array.isArray(state.movimentacoesEstoque)) state.movimentacoesEstoque = [];
  state.movimentacoesEstoque.unshift({
    id: uid('mov'),
    comprovante: codigoComprovante,
    itemId: item.id,
    itemNome: item.nome,
    tipo,
    quantidade: tipo === 'ajuste' ? item.saldo : qtd,
    setorId: item.setorId,
    destinoSetorId: tipo === 'transferencia' ? payload.destinoSetorId : null,
    atividadeId: payload.atividadeId || null,
    compraId: payload.compraId || null,
    responsavel: usuario.nome,
    data: todayIso(),
    motivo: payload.motivo?.trim() || ''
  });

  return saveState(state);
}

function _editarAtividade(atividadeId, patch, usuario) {
  const state = loadState();
  const alvo = state.atividades.find((a) => a.id === atividadeId);
  if (!alvo || !podeVerRegistro(usuario, alvo)) return state;

  if (!Array.isArray(alvo.historico)) alvo.historico = [];
  const motivo = patch.motivo?.trim() || 'Sem motivo informado';
  const mudancas = [];

  if (patch.prazo !== undefined && patch.prazo !== alvo.prazo && podeAlterarPrazoAtividade(usuario, alvo)) {
    const anterior = alvo.prazo || 'sem prazo';
    alvo.prazo = patch.prazo;
    mudancas.push(`Prazo alterado de ${anterior} para ${patch.prazo} (${motivo})`);
  }

  if (podeGerenciarAtividade(usuario, alvo)) {
    if (patch.responsavel && patch.responsavel !== alvo.responsavel) {
      const elegiveis = listarMembrosAtivos(state, alvo.setorId);
      const escolhido = elegiveis.find((m) => m.nome === patch.responsavel || m.id === patch.responsavel);
      if (!escolhido) {
        throw new Error('O responsável deve ser um membro ativo do setor.');
      }
      const anterior = alvo.responsavel;
      alvo.responsavel = escolhido.nome;
      alvo.responsavelId = escolhido.id;
      mudancas.push(`Responsável alterado de ${anterior} para ${escolhido.nome}`);
    }
    if (patch.status && patch.status !== alvo.status) {
      const anterior = alvo.status;
      alvo.status = patch.status;
      mudancas.push(`Status alterado de ${anterior} para ${patch.status} (${motivo})`);
    }
  }

  for (const desc of mudancas) {
    alvo.historico.unshift({
      id: uid('hist'),
      autor: `${usuario.nome} (${usuario.cargo})`,
      data: todayIso(),
      descricao: desc
    });
    pushAviso(state, {
      titulo: `${alvo.codigo}: ${alvo.titulo}`,
      detalhe: `${usuario.nome} — ${desc}`,
      setorId: alvo.setorId,
      targetView: 'atividades',
      targetId: alvo.id
    });
  }

  return saveState(state);
}

function _validarAta(ataId, tipoValidacao, usuario) {
  const state = loadState();
  const ata = state.atas.find((a) => a.id === ataId);
  if (!ata) return state;

  if (!ata.validacoes) {
    ata.validacoes = { financeiro: null, capitao: null };
  }

  if (tipoValidacao === 'financeiro' && podeValidarAtaFinanceiro(usuario)) {
    ata.validacoes.financeiro = { por: usuario.nome, data: todayIso() };
  } else if (tipoValidacao === 'capitao' && podeValidarAtaCapitao(usuario)) {
    ata.validacoes.capitao = { por: usuario.nome, data: todayIso() };
  } else {
    throw new Error('Sua conta não pode registrar esta validação.');
  }

  const completa = Boolean(ata.validacoes.financeiro && ata.validacoes.capitao);
  pushAviso(state, {
    titulo: `${ata.codigo}: validação registrada`,
    detalhe: `${usuario.nome} (${tipoValidacao === 'financeiro' ? 'Financeiro' : 'Capitão'}). ${
      completa ? 'Ata totalmente validada.' : 'Aguardando a segunda validação.'
    }`,
    setorId: ata.setorId,
    targetView: 'atas',
    targetId: ata.id
  });

  return saveState(state);
}

function _marcarAvisosLidos(usuario) {
  const state = loadState();
  for (const av of state.avisos || []) {
    if (usuario.cargo === 'Capitão' || av.setorId === usuario.setorId) {
      av.lido = true;
    }
  }
  return saveState(state);
}

function _atualizarDisponibilidade(slotKey, status, usuario) {
  const state = loadState();
  if (!state.disponibilidade) state.disponibilidade = {};
  if (!state.disponibilidade[usuario.id]) state.disponibilidade[usuario.id] = {};
  state.disponibilidade[usuario.id][slotKey] = status;
  return saveState(state);
}

function _registrarExcecaoDisponibilidade({ data, status }, usuario) {
  const state = loadState();
  if (!data) throw new Error('Informe a data da exceção.');
  if (!Array.isArray(state.excecoesDisponibilidade)) state.excecoesDisponibilidade = [];
  const existing = state.excecoesDisponibilidade.find(
    (e) => e.usuarioId === usuario.id && e.data === data
  );
  if (existing) {
    existing.status = status;
  } else {
    state.excecoesDisponibilidade.unshift({
      id: uid('exc'),
      usuarioId: usuario.id,
      data,
      status
    });
  }
  return saveState(state);
}

function _removerExcecaoDisponibilidade(excecaoId, usuario) {
  const state = loadState();
  state.excecoesDisponibilidade = (state.excecoesDisponibilidade || []).filter(
    (e) => !(e.id === excecaoId && e.usuarioId === usuario.id)
  );
  return saveState(state);
}

function _agendarReuniaoSetorial(payload, usuario) {
  const state = loadState();
  const rsvp = {};
  for (const pid of payload.participantes || []) {
    rsvp[pid] = pid === usuario.id ? 'confirmado' : 'pendente';
  }
  const novo = {
    id: uid('ev'),
    titulo: payload.titulo.trim(),
    tipo: 'reuniao',
    inicio: payload.inicio,
    fim: payload.inicio,
    setorId: usuario.setorId,
    subsetor: payload.visibilidade === 'subsetor' ? usuario.subsetor : null,
    visibilidade: payload.visibilidade || 'setor',
    horario: payload.horario || '',
    duracao: payload.duracao || '60 min',
    localOuLink: payload.localOuLink?.trim() || '',
    participantes: payload.participantes || [],
    rsvp,
    ataId: null,
    cancelada: false,
    descricao: payload.descricao?.trim() || ''
  };
  state.eventos.push(novo);
  state.eventos.sort((a, b) => a.inicio.localeCompare(b.inicio));

  pushAviso(state, {
    titulo: `Reunião marcada: ${novo.titulo}`,
    detalhe: `${usuario.nome} agendou para ${novo.inicio} (${novo.horario || 'horário a confirmar'}). Convidados: ${novo.participantes.length}.`,
    setorId: usuario.setorId,
    targetView: 'calendario',
    targetId: novo.id
  });
  return saveState(state);
}

function _responderConviteReuniao(eventoId, resposta, usuario) {
  const state = loadState();
  const ev = state.eventos.find((e) => e.id === eventoId);
  if (!ev) return state;
  if (!ev.rsvp) ev.rsvp = {};
  ev.rsvp[usuario.id] = resposta;
  return saveState(state);
}

function _atualizarReuniaoSetorial(eventoId, patch, usuario) {
  const state = loadState();
  const ev = state.eventos.find((e) => e.id === eventoId);
  if (!ev || ev.setorId !== usuario.setorId) return state;

  let remarcada = false;
  if (patch.inicio && patch.inicio !== ev.inicio) {
    ev.inicio = patch.inicio;
    ev.fim = patch.inicio;
    remarcada = true;
  }
  if (patch.horario !== undefined) ev.horario = patch.horario;
  if (patch.duracao !== undefined) ev.duracao = patch.duracao;
  if (patch.localOuLink !== undefined) ev.localOuLink = patch.localOuLink;
  if (patch.ataId !== undefined) ev.ataId = patch.ataId || null;

  if (patch.cancelada) {
    ev.cancelada = true;
    pushAviso(state, {
      titulo: `Reunião cancelada: ${ev.titulo}`,
      detalhe: `${usuario.nome} cancelou a reunião de ${ev.inicio}.`,
      setorId: ev.setorId,
      targetView: 'calendario',
      targetId: ev.id
    });
  } else if (remarcada) {
    pushAviso(state, {
      titulo: `Reunião remarcada: ${ev.titulo}`,
      detalhe: `${usuario.nome} alterou a data para ${ev.inicio} (${ev.horario || 'a confirmar'}).`,
      setorId: ev.setorId,
      targetView: 'calendario',
      targetId: ev.id
    });
  }

  state.eventos.sort((a, b) => a.inicio.localeCompare(b.inicio));
  return saveState(state);
}

function _criarPautaDiretoria(payload, usuario) {
  if (!podeGerenciarDiretoria(usuario)) {
    throw new Error('Somente Gerentes e Líderes podem registrar pautas da Diretoria.');
  }
  const state = loadState();
  const num = state.diretoria.pautas.length + 1;
  const encaminhamentos = (payload.encaminhamentoTexto || '').trim()
    ? [
        {
          id: uid('denc'),
          texto: payload.encaminhamentoTexto.trim(),
          responsavel: payload.encaminhamentoResponsavel?.trim() || `${usuario.nome} (${usuario.setor})`,
          prazo: payload.encaminhamentoPrazo || todayIso(),
          status: 'pendente'
        }
      ]
    : [];

  state.diretoria.pautas.unshift({
    id: uid('dir'),
    codigo: `DIR-2027-${String(num).padStart(2, '0')}`,
    titulo: payload.titulo.trim(),
    data: payload.data || todayIso(),
    autor: `${usuario.nome} (${usuario.setor})`,
    resumo: payload.resumo?.trim() || '',
    decisoes: payload.decisoes?.trim() || '',
    encaminhamentos
  });
  return saveState(state);
}

function _atualizarEncaminhamentoDiretoria(pautaId, encId, status, usuario) {
  if (!podeGerenciarDiretoria(usuario)) return loadState();
  const state = loadState();
  const pauta = state.diretoria.pautas.find((p) => p.id === pautaId);
  const enc = pauta?.encaminhamentos.find((e) => e.id === encId);
  if (enc) enc.status = status;
  return saveState(state);
}

function _cadastrarMembro(payload, usuario) {
  if (!podeGerenciarMembros(usuario)) {
    throw new Error('Somente Líder ou Gerente pode cadastrar membros do setor.');
  }
  const state = loadState();
  const setor = getSetorById(usuario.setorId);
  const nome = payload.nome.trim();
  const email = payload.email.trim().toLowerCase();
  if (state.membros.some((m) => m.email?.toLowerCase() === email)) {
    throw new Error('Já existe uma conta cadastrada com esse e-mail.');
  }
  const subsetor = payload.subsetor || setor?.subsetores[0] || usuario.subsetor;
  const cargo = payload.cargo || 'Membro';
  const novo = {
    id: uid('usr'),
    nome,
    email,
    iniciais: iniciaisDe(nome),
    setorId: usuario.setorId,
    setor: usuario.setor,
    subsetor,
    cargo,
    ativo: true,
    permissoes: permissoesPorCargo(cargo, subsetor)
  };
  state.membros.push(novo);
  return saveState(state);
}

function _atualizarMembro(membroId, patch, usuario) {
  if (!podeGerenciarMembros(usuario)) {
    throw new Error('Somente Líder ou Gerente pode editar vínculos.');
  }
  const state = loadState();
  const alvo = state.membros.find((m) => m.id === membroId && m.setorId === usuario.setorId);
  if (!alvo) throw new Error('Membro não encontrado neste setor.');
  if (patch.subsetor) alvo.subsetor = patch.subsetor;
  if (patch.cargo) alvo.cargo = patch.cargo;
  alvo.permissoes = permissoesPorCargo(alvo.cargo, alvo.subsetor);
  return saveState(state);
}

function _alternarStatusMembro(membroId, ativo, usuario) {
  if (!podeGerenciarMembros(usuario)) {
    throw new Error('Somente Líder ou Gerente pode alterar o status da conta.');
  }
  const state = loadState();
  const alvo = state.membros.find((m) => m.id === membroId && m.setorId === usuario.setorId);
  if (!alvo) throw new Error('Membro não encontrado neste setor.');
  if (alvo.id === usuario.id && !ativo) {
    throw new Error('Você não pode desativar a própria conta em uso.');
  }
  alvo.ativo = ativo;
  return saveState(state);
}

function _resetarDadosDemo() {
  return saveState(normalizeState(null));
}

// API pública assíncrona (pronta para troca por fetch/HTTP)
export const atualizarEtapaEntrega = asAsync(_atualizarEtapaEntrega);
export const criarAtividade = asAsync(_criarAtividade);
export const atualizarStatusAtividade = asAsync(_atualizarStatusAtividade);
export const criarEvento = asAsync(_criarEvento);
export const publicarAta = asAsync(_publicarAta);
export const gerarCartaoDeEncaminhamento = asAsync(_gerarCartaoDeEncaminhamento);
export const registrarCompraRapida = asAsync(_registrarCompraRapida);
export const registrarCompraFormal = asAsync(_registrarCompraFormal);
export const aprovarCompra = asAsync(_aprovarCompra);
export const registrarRecebimento = asAsync(_registrarRecebimento);
export const adicionarEtapaChecklist = asAsync(_adicionarEtapaChecklist);
export const renomearEtapaChecklist = asAsync(_renomearEtapaChecklist);
export const promoverEtapaParaAtividade = asAsync(_promoverEtapaParaAtividade);
export const alternarEtapaChecklist = asAsync(_alternarEtapaChecklist);
export const moverEtapaChecklist = asAsync(_moverEtapaChecklist);
export const removerEtapaChecklist = asAsync(_removerEtapaChecklist);
export const adicionarComentarioAtividade = asAsync(_adicionarComentarioAtividade);
export const cadastrarItemEstoque = asAsync(_cadastrarItemEstoque);
export const registrarMovimentacaoEstoque = asAsync(_registrarMovimentacaoEstoque);
export const editarAtividade = asAsync(_editarAtividade);
export const validarAta = asAsync(_validarAta);
export const marcarAvisosLidos = asAsync(_marcarAvisosLidos);
export const atualizarDisponibilidade = asAsync(_atualizarDisponibilidade);
export const registrarExcecaoDisponibilidade = asAsync(_registrarExcecaoDisponibilidade);
export const removerExcecaoDisponibilidade = asAsync(_removerExcecaoDisponibilidade);
export const agendarReuniaoSetorial = asAsync(_agendarReuniaoSetorial);
export const responderConviteReuniao = asAsync(_responderConviteReuniao);
export const atualizarReuniaoSetorial = asAsync(_atualizarReuniaoSetorial);
export const criarPautaDiretoria = asAsync(_criarPautaDiretoria);
export const atualizarEncaminhamentoDiretoria = asAsync(_atualizarEncaminhamentoDiretoria);
export const cadastrarMembro = asAsync(_cadastrarMembro);
export const atualizarMembro = asAsync(_atualizarMembro);
export const alternarStatusMembro = asAsync(_alternarStatusMembro);
export const resetarDadosDemo = asAsync(_resetarDadosDemo);
