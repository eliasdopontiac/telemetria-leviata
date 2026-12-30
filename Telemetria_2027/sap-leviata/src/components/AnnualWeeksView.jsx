import React, { useMemo, useState } from 'react';
import { addDaysIso, cn, formatDateShort } from '../lib/cn';
import { Badge, Card, INPUT_CLASS } from './Ui';
import { ActivitySectorTags } from './ActivitySectorTags';

const MESES_ABREV = [
  'JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN',
  'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'
];

const PRIORIDADE_META = {
  critica: { label: 'Crítica', tone: 'rose' },
  alta: { label: 'Alta', tone: 'orange' },
  media: { label: 'Média', tone: 'sky' },
  baixa: { label: 'Baixa', tone: 'neutral' }
};

const STATUS_META = {
  a_fazer: { label: 'Não iniciado', tone: 'neutral' },
  em_andamento: { label: 'Em andamento', tone: 'royal' },
  aguardando_material: { label: 'Aguard. material', tone: 'orange' },
  concluida: { label: 'Concluído', tone: 'emerald' }
};

function isIsoDate(value) {
  return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value));
}

function weekIndexOf(iso, isEnd = false, startIso = null) {
  const ref = isEnd && startIso && iso > startIso ? addDaysIso(iso, -3) : iso;
  const [y, m, d] = ref.split('-').map(Number);
  return { y, idx: (m - 1) * 4 + Math.min(3, Math.floor((d - 1) / 7)) };
}

function calcProgresso(at) {
  if (at.status === 'concluida') return 100;
  const checklist = at.checklist || [];
  if (checklist.length === 0) return 0;
  const feitas = checklist.filter((c) => c.concluida).length;
  return Math.round((feitas / checklist.length) * 100);
}

function extrairFrente(at) {
  const match = (at.descricao || '').match(/\[Frente:\s*([^·\]]+)/i);
  if (match && match[1]) return match[1].trim();
  return at.subsetor || 'Geral';
}

function formatDependencias(at, mapaCodigos) {
  const codigos = (at.dependeDe || [])
    .map((id) => mapaCodigos.get(id))
    .filter(Boolean);
  const partes = [...codigos];
  if (at.dependenciaNota && at.dependenciaNota.trim()) {
    partes.push(at.dependenciaNota.trim());
  }
  return partes.length > 0 ? partes.join(', ') : '—';
}

function barColorClass(at, atrasada) {
  if (at.status === 'concluida') return 'bg-emerald-500';
  if (atrasada) return 'bg-rose-500';
  if (at.status === 'aguardando_material') return 'bg-amber-500';
  if (at.caminhoCritico || at.prioridade === 'critica') return 'bg-[#FF6705]';
  if (at.status === 'em_andamento') return 'bg-[#024ED7]';
  return 'bg-sky-500';
}

export function AnnualWeeksView({
  atividades = [],
  todasAtividades = null,
  hoje,
  onOpenActivity
}) {
  const [anoEscolhido, setAnoEscolhido] = useState(null);
  const [alcance, setAlcance] = useState('ativos');

  const mapaCodigos = useMemo(() => {
    const base = todasAtividades || atividades;
    return new Map(base.map((a) => [a.id, a.codigo]));
  }, [todasAtividades, atividades]);

  const anoHoje = isIsoDate(hoje) ? Number(hoje.slice(0, 4)) : 2027;
  const semanaAtualInfo = isIsoDate(hoje) ? weekIndexOf(hoje, false) : { y: anoHoje, idx: 0 };

  const { contagemPorAno, semPrazo, comPrazoValido } = useMemo(() => {
    const counts = new Map();
    const sem = [];
    const valid = [];

    for (const at of atividades) {
      if (!isIsoDate(at.prazo)) {
        if (at.status !== 'concluida') sem.push(at);
        continue;
      }
      const startIso = isIsoDate(at.inicio) ? at.inicio : at.prazo;
      const startInfo = weekIndexOf(startIso, false);
      const endInfo = weekIndexOf(at.prazo, true, startIso);
      const anosDaAtividade = new Set([startInfo.y, endInfo.y]);
      for (const y of anosDaAtividade) {
        counts.set(y, (counts.get(y) || 0) + 1);
      }
      valid.push({ at, startIso, startInfo, endInfo });
    }

    return { contagemPorAno: counts, semPrazo: sem, comPrazoValido: valid };
  }, [atividades]);

  const anoPadrao = useMemo(() => {
    const candidatos = [...contagemPorAno.entries()]
      .filter(([y]) => y >= anoHoje)
      .sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    if (candidatos.length > 0) return candidatos[0][0];
    return anoHoje;
  }, [contagemPorAno, anoHoje]);

  const ano = anoEscolhido ?? anoPadrao;

  const anosDisponiveis = useMemo(() => {
    const set = new Set([anoHoje, ano, ...contagemPorAno.keys()]);
    return [...set].sort((a, b) => a - b);
  }, [anoHoje, ano, contagemPorAno]);

  const linhas = useMemo(() => {
    const result = [];
    for (const { at, startIso, startInfo, endInfo } of comPrazoValido) {
      if (startInfo.y > ano || endInfo.y < ano) continue;
      const rawFrom = startInfo.y < ano ? 0 : startInfo.idx;
      const rawTo = endInfo.y > ano ? 47 : endInfo.idx;
      const fromIdx = Math.max(0, Math.min(47, rawFrom));
      const toIdx = Math.max(fromIdx, Math.min(47, rawTo));
      const labelPeriodo =
        startInfo.y === endInfo.y
          ? startInfo.idx === endInfo.idx
            ? `S${startInfo.idx + 1}`
            : `S${startInfo.idx + 1}–S${endInfo.idx + 1}`
          : `S${fromIdx + 1}–S${toIdx + 1}`;
      const progresso = calcProgresso(at);
      const atrasada = Boolean(at.prazo < hoje && at.status !== 'concluida');
      result.push({
        at,
        startIso,
        fromIdx,
        toIdx,
        labelPeriodo,
        progresso,
        atrasada,
        frente: extrairFrente(at),
        dependencias: formatDependencias(at, mapaCodigos)
      });
    }
    return result.sort(
      (a, b) =>
        a.fromIdx - b.fromIdx ||
        a.toIdx - b.toIdx ||
        (a.at.codigo || '').localeCompare(b.at.codigo || '')
    );
  }, [comPrazoValido, ano, hoje, mapaCodigos]);

  const { mesInicio, mesFim } = useMemo(() => {
    if (alcance === 'ano' || linhas.length === 0) {
      return { mesInicio: 0, mesFim: 11 };
    }
    const minMes = Math.min(...linhas.map((l) => Math.floor(l.fromIdx / 4)));
    const maxMes = Math.max(...linhas.map((l) => Math.floor(l.toIdx / 4)));
    const adjustedFim = Math.min(11, Math.max(maxMes, minMes + 3));
    return { mesInicio: minMes, mesFim: adjustedFim };
  }, [alcance, linhas]);

  const mesesVisiveis = [];
  for (let m = mesInicio; m <= mesFim; m++) mesesVisiveis.push(m);
  const semanasVisiveis = [];
  for (let w = mesInicio * 4; w < (mesFim + 1) * 4; w++) semanasVisiveis.push(w);

  const totalAtividades = linhas.length;
  const concluidas = linhas.filter((l) => l.at.status === 'concluida').length;
  const emAndamento = linhas.filter((l) => l.at.status === 'em_andamento').length;
  const criticas = linhas.filter((l) => l.at.caminhoCritico).length;
  const atrasadas = linhas.filter((l) => l.atrasada).length;
  const progressoMedio =
    totalAtividades > 0
      ? (linhas.reduce((acc, l) => acc + l.progresso, 0) / totalAtividades).toLocaleString(
          'pt-BR',
          { minimumFractionDigits: 1, maximumFractionDigits: 1 }
        )
      : '0,0';

  return (
    <Card className="min-w-0 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Cronograma de Atividades — {ano} ({MESES_ABREV[mesInicio]} a {MESES_ABREV[mesFim]})
          </h2>
          <p className="text-xs text-slate-500">
            Formato de planilha Gantt com 4 semanas por mês. Clique em qualquer linha para abrir a atividade.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setAlcance('ativos')}
              className={cn(
                'rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors',
                alcance === 'ativos'
                  ? 'bg-white text-[#024ED7] shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              Meses ativos
            </button>
            <button
              type="button"
              onClick={() => setAlcance('ano')}
              className={cn(
                'rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors',
                alcance === 'ano'
                  ? 'bg-white text-[#024ED7] shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              Ano inteiro (S1–S48)
            </button>
          </div>
          <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            Ano
            <select
              aria-label="Ano"
              className={cn(INPUT_CLASS, 'w-auto py-1 text-xs')}
              value={ano}
              onChange={(e) => setAnoEscolhido(Number(e.target.value))}
            >
              {anosDisponiveis.map((opcao) => (
                <option key={opcao} value={opcao}>
                  {opcao} ({contagemPorAno.get(opcao) || 0})
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Painel de indicadores idêntico ao topo da planilha */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Total de atividades
          </p>
          <p className="mt-0.5 text-lg font-bold tabular-nums text-slate-900">{totalAtividades}</p>
        </div>
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
            Concluídas
          </p>
          <p className="mt-0.5 text-lg font-bold tabular-nums text-emerald-800">{concluidas}</p>
        </div>
        <div className="rounded-lg border border-blue-200 bg-blue-50/60 px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#024ED7]">
            Em andamento
          </p>
          <p className="mt-0.5 text-lg font-bold tabular-nums text-[#024ED7]">{emAndamento}</p>
        </div>
        <div className="rounded-lg border border-rose-200 bg-rose-50/60 px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-rose-700">
            Caminho crítico
          </p>
          <p className="mt-0.5 text-lg font-bold tabular-nums text-rose-800">{criticas}</p>
        </div>
        <div className="rounded-lg border border-orange-200 bg-orange-50/60 px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#C2410C]">
            Atrasadas
          </p>
          <p className="mt-0.5 text-lg font-bold tabular-nums text-[#C2410C]">{atrasadas}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Progresso médio
          </p>
          <p className="mt-0.5 text-lg font-bold tabular-nums text-slate-900">{progressoMedio}%</p>
        </div>
      </div>

      {/* Legenda de cores das barras Gantt */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-600">
        {[
          { label: 'Concluída', cls: 'bg-emerald-500' },
          { label: 'Atrasada', cls: 'bg-rose-500' },
          { label: 'Caminho crítico', cls: 'bg-[#FF6705]' },
          { label: 'Em andamento', cls: 'bg-[#024ED7]' },
          { label: 'Aguardando material', cls: 'bg-amber-500' },
          { label: 'Planejada', cls: 'bg-sky-500' }
        ].map((item) => (
          <span key={item.label} className="inline-flex items-center gap-1.5">
            <span className={cn('h-2.5 w-4 rounded-xs', item.cls)} />
            {item.label}
          </span>
        ))}
      </div>

      {/* Tabela Gantt estilo planilha */}
      <div className="overflow-x-auto max-h-[72vh] overflow-y-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-max min-w-full border-collapse text-left text-xs">
          <thead>
            <tr className="h-8">
              <th
                colSpan={9}
                className="sticky top-0 left-0 z-30 h-8 bg-[#052659] px-3 text-left text-[11px] font-bold uppercase tracking-wider text-white border-r border-blue-900 whitespace-nowrap"
              >
                Detalhamento das atividades
              </th>
              {mesesVisiveis.map((m) => (
                <th
                  key={m}
                  colSpan={4}
                  className={cn(
                    'sticky top-0 z-20 h-8 border-l-2 border-white/25 px-2 text-center text-[11px] font-bold uppercase tracking-wider text-white whitespace-nowrap',
                    m % 2 === 0 ? 'bg-[#024ED7]' : 'bg-[#0B3A8C]'
                  )}
                >
                  Mês {m + 1} — {MESES_ABREV[m]}/{String(ano).slice(-2)}
                </th>
              ))}
            </tr>
            <tr className="h-8 bg-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-600">
              <th className="sticky top-8 left-0 z-30 w-[76px] min-w-[76px] border-b border-r border-slate-200 bg-slate-100 px-2 whitespace-nowrap">
                ID
              </th>
              <th className="sticky top-8 z-20 min-w-[104px] border-b border-r border-slate-200 bg-slate-100 px-2 whitespace-nowrap">
                Frente / Sub.
              </th>
              <th className="sticky top-8 lg:left-[76px] lg:z-30 z-20 min-w-[230px] max-w-[300px] border-b border-r border-slate-200 bg-slate-100 px-2 whitespace-nowrap">
                Atividade
              </th>
              <th className="sticky top-8 z-20 min-w-[82px] border-b border-r border-slate-200 bg-slate-100 px-2 whitespace-nowrap">
                Prioridade
              </th>
              <th className="sticky top-8 z-20 min-w-[120px] max-w-[160px] border-b border-r border-slate-200 bg-slate-100 px-2 whitespace-nowrap">
                Dependências
              </th>
              <th className="sticky top-8 z-20 min-w-[120px] max-w-[160px] border-b border-r border-slate-200 bg-slate-100 px-2 whitespace-nowrap">
                Responsável
              </th>
              <th className="sticky top-8 z-20 min-w-[118px] border-b border-r border-slate-200 bg-slate-100 px-2 whitespace-nowrap">
                Status
              </th>
              <th className="sticky top-8 z-20 min-w-[48px] border-b border-r border-slate-200 bg-slate-100 px-2 text-right whitespace-nowrap">
                %
              </th>
              <th className="sticky top-8 z-20 min-w-[72px] border-b border-r border-slate-200 bg-slate-100 px-2 text-center whitespace-nowrap">
                Período
              </th>
              {semanasVisiveis.map((w) => {
                const ehSemanaAtual = ano === semanaAtualInfo.y && w === semanaAtualInfo.idx;
                return (
                  <th
                    key={w}
                    className={cn(
                      'sticky top-8 z-20 w-8 min-w-[32px] border-b border-r border-slate-200 px-1 text-center font-mono-tech text-[10px] whitespace-nowrap',
                      w % 4 === 0 && 'border-l-2 border-l-slate-300',
                      ehSemanaAtual
                        ? 'bg-blue-100 text-[#024ED7]'
                        : 'bg-slate-100 text-slate-600'
                    )}
                  >
                    S{w + 1}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200">
            {linhas.length === 0 ? (
              <tr>
                <td
                  colSpan={9 + semanasVisiveis.length}
                  className="px-4 py-10 text-center text-sm text-slate-400"
                >
                  Nenhuma atividade com prazo em {ano} para os filtros selecionados.
                </td>
              </tr>
            ) : (
              linhas.map((linha) => {
                const { at, startIso, fromIdx, toIdx, labelPeriodo, progresso, atrasada, frente, dependencias } = linha;
                const pMeta = PRIORIDADE_META[at.prioridade] || PRIORIDADE_META.media;
                const sMeta = STATUS_META[at.status] || STATUS_META.a_fazer;
                const corBarra = barColorClass(at, atrasada);
                const tooltipTexto = `${at.codigo} — ${at.titulo} (${formatDateShort(startIso)} → ${formatDateShort(at.prazo)})`;

                return (
                  <tr
                    key={at.id}
                    onClick={() => onOpenActivity(at.id)}
                    className="group cursor-pointer bg-white even:bg-slate-50/70 hover:bg-blue-50/60 transition-colors"
                  >
                    <td className="sticky left-0 z-10 w-[76px] min-w-[76px] border-r border-slate-200 bg-white group-even:bg-slate-50 group-hover:bg-blue-50 px-2 py-2 font-mono-tech text-[11px] font-semibold text-slate-700 whitespace-nowrap">
                      {at.codigo}
                    </td>
                    <td className="border-r border-slate-200 px-2 py-2 text-[11px] text-slate-600 whitespace-nowrap">
                      {frente}
                    </td>
                    <td className="lg:sticky lg:left-[76px] lg:z-10 min-w-[230px] max-w-[300px] border-r border-slate-200 bg-white group-even:bg-slate-50 group-hover:bg-blue-50 px-2 py-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenActivity(at.id);
                        }}
                        className="block w-full cursor-pointer text-left font-medium text-slate-900 leading-snug line-clamp-2 hover:text-[#024ED7]"
                        title={tooltipTexto}
                      >
                        {at.titulo}
                      </button>
                      <ActivitySectorTags activity={at} />
                    </td>
                    <td className="border-r border-slate-200 px-2 py-2 whitespace-nowrap">
                      <Badge tone={pMeta.tone}>{pMeta.label}</Badge>
                    </td>
                    <td
                      className="max-w-[160px] truncate border-r border-slate-200 px-2 py-2 text-[11px] text-slate-600"
                      title={dependencias}
                    >
                      {dependencias}
                    </td>
                    <td
                      className="max-w-[160px] truncate border-r border-slate-200 px-2 py-2 text-[11px] text-slate-700"
                      title={at.responsavel || 'A definir'}
                    >
                      {at.responsavel || 'A definir'}
                    </td>
                    <td className="border-r border-slate-200 px-2 py-2 whitespace-nowrap">
                      <Badge tone={atrasada ? 'rose' : sMeta.tone}>
                        {atrasada ? 'Atrasada' : sMeta.label}
                      </Badge>
                    </td>
                    <td className="border-r border-slate-200 px-2 py-2 text-right font-mono-tech text-[11px] text-slate-600 whitespace-nowrap">
                      {progresso}%
                    </td>
                    <td className="border-r border-slate-200 px-2 py-2 text-center font-mono-tech text-[11px] font-medium text-slate-700 whitespace-nowrap">
                      {labelPeriodo}
                    </td>
                    {semanasVisiveis.map((w) => {
                      const ativa = w >= fromIdx && w <= toIdx;
                      const ehSemanaAtual = ano === semanaAtualInfo.y && w === semanaAtualInfo.idx;
                      return (
                        <td
                          key={w}
                          title={ativa ? tooltipTexto : undefined}
                          className={cn(
                            'w-8 min-w-[32px] border-r border-slate-100 p-0',
                            w % 4 === 0 && 'border-l-2 border-l-slate-200',
                            !ativa && ehSemanaAtual && 'bg-blue-50/50'
                          )}
                        >
                          {ativa && (
                            <div
                              className={cn(
                                'h-5 w-full',
                                corBarra,
                                w === fromIdx && 'rounded-l',
                                w === toIdx && 'rounded-r'
                              )}
                            />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {semPrazo.length > 0 && (
        <details className="border-t border-slate-200 pt-3">
          <summary className="cursor-pointer text-sm font-semibold text-slate-700">
            Atividades sem prazo válido ({semPrazo.length})
          </summary>
          <ul className="mt-2 space-y-1.5">
            {semPrazo.map((at) => (
              <li key={at.id} className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenActivity(at.id)}
                  className="cursor-pointer text-left text-sm text-[#024ED7] hover:underline"
                >
                  {at.codigo} · {at.titulo}
                </button>
                <ActivitySectorTags activity={at} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  );
}
