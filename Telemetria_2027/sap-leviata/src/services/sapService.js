import { SETORES_OFICIAIS } from '../data/estruturaEquipe';
import { addDaysIso, getCurrentLocalIso, parseIsoDateMs } from '../lib/cn';

export function gerarEventosAniversario(membros = [], ano) {
  const anoNum = Number(ano);
  if (!Number.isInteger(anoNum) || anoNum < 1900 || anoNum > 2200) return [];
  const bissexto = (anoNum % 4 === 0 && anoNum % 100 !== 0) || anoNum % 400 === 0;
  return (membros || [])
    .filter((m) => m.ativo !== false && typeof m.dataNascimento === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(m.dataNascimento))
    .map((m) => {
      const [, mm, rawDd] = m.dataNascimento.split('-');
      const dd = mm === '02' && rawDd === '29' && !bissexto ? '28' : rawDd;
      const dataIso = `${anoNum}-${mm}-${dd}`;
      return {
        id: `bday-${m.id}-${anoNum}`,
        titulo: `Aniversário: ${m.nome}`,
        tipo: 'aniversario',
        inicio: dataIso,
        fim: dataIso,
        setorId: null,
        subsetor: null,
        visibilidade: 'equipe',
        automatico: true,
        membroId: m.id,
        descricao: `Aniversário de ${m.nome} (${m.setor} · ${m.subsetor}).`
      };
    });
}

export function avaliarRiscoMarco(marco, state) {
  if (!marco.entregaVinculadaId) {
    return { emRisco: false, motivo: null, etapaCritica: null };
  }
  const entrega = (state.entregasCompartilhadas || []).find(
    (e) => e.id === marco.entregaVinculadaId
  );
  if (!entrega || !Array.isArray(entrega.etapas) || entrega.etapas.length === 0) {
    return { emRisco: false, motivo: null, etapaCritica: null };
  }

  const marcoMs = parseIsoDateMs(marco.data);
  if (marcoMs === null) return { emRisco: false, motivo: null, etapaCritica: null };

  const ordenadas = [...entrega.etapas].sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
  const projectedEndById = new Map();
  let critica = null;
  let criticaEndIso = null;

  for (const etapa of ordenadas) {
    const startMs = parseIsoDateMs(etapa.inicio) ?? marcoMs;
    const endMs = parseIsoDateMs(etapa.fim) ?? startMs;
    const duracaoDias = Math.max(1, Math.round((endMs - startMs) / 86400000) + 1);

    const deps = Array.isArray(etapa.dependeDe)
      ? etapa.dependeDe
      : etapa.dependeDe
        ? [etapa.dependeDe]
        : [];

    let effStartMs = startMs;
    for (const depId of deps) {
      const depEndMs = projectedEndById.get(depId);
      if (depEndMs !== undefined && depEndMs + 86400000 > effStartMs) {
        effStartMs = depEndMs + 86400000;
      }
    }

    const effEndMs =
      etapa.status === 'concluida'
        ? endMs
        : Math.max(endMs, effStartMs + (duracaoDias - 1) * 86400000);
    projectedEndById.set(etapa.id, effEndMs);

    if (etapa.status !== 'concluida' && effEndMs >= marcoMs) {
      const effEndIso = addDaysIso('1970-01-01', Math.round(effEndMs / 86400000));
      if (!critica || effEndMs > parseIsoDateMs(criticaEndIso)) {
        critica = etapa;
        criticaEndIso = effEndIso;
      }
    }
  }

  if (critica) {
    return {
      emRisco: true,
      motivo: `"${critica.titulo}" com previsão para ${criticaEndIso}, comprometendo o marco em ${marco.data}.`,
      etapaCritica: critica
    };
  }
  return { emRisco: false, motivo: null, etapaCritica: null };
}

export function obterResumoProjetoCapitao(state) {
  const refDate = getCurrentLocalIso();
  const setores = SETORES_OFICIAIS.map((setor) => {
    const ats = state.atividades.filter((a) => a.setorId === setor.id);
    const emAndamento = ats.filter((a) => a.status === 'em_andamento').length;
    const concluidas = ats.filter((a) => a.status === 'concluida').length;
    const bloqueadas = ats.filter((a) => a.status === 'aguardando_material').length;
    const atrasadas = ats.filter((a) => a.prazo && a.prazo < refDate && a.status !== 'concluida').length;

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
