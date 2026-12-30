import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Crosshair, Layers, MapPin, Maximize, Plus } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Badge, Button, Card, INPUT_CLASS, LABEL_CLASS } from './Ui';
import { ActivitySectorTags } from './ActivitySectorTags';
import { cn, formatDateShort, getCurrentLocalIso } from '../lib/cn';
import { apiListPinosMontagem, apiSavePinoMontagem } from '../services/apiClient';
import casco from '../assets/poraque-vista-superior.webp';
import placas from '../assets/poraque-placas-solares.webp';

const REFERENCIAS = [
  { id: 'caixa-eletrica', nome: 'Caixa elétrica', x: 29, y: 76, atividadeIds: ['nv-est-05', 'nv-est-09', 'taiga-el-166'] },
  { id: 'volante', nome: 'Volante', x: 49, y: 20, atividadeIds: ['taiga-el-180'] }
];

const STATUS = {
  a_fazer: { label: 'A fazer', tone: 'neutral', cor: 'bg-slate-500' },
  em_andamento: { label: 'Em andamento', tone: 'royal', cor: 'bg-blue-600' },
  aguardando_material: { label: 'Aguardando material', tone: 'orange', cor: 'bg-orange-700' },
  concluida: { label: 'Concluída', tone: 'emerald', cor: 'bg-emerald-700' }
};

function resumirAtividades(atividades, hoje) {
  const contagem = { a_fazer: 0, em_andamento: 0, aguardando_material: 0, concluida: 0 };
  let atrasadas = 0;
  for (const atividade of atividades) {
    const status = Object.hasOwn(STATUS, atividade.status) ? atividade.status : 'a_fazer';
    contagem[status] += 1;
    if (status !== 'concluida' && atividade.prazo && atividade.prazo < hoje) atrasadas += 1;
  }
  const total = atividades.length;
  return { total, contagem, atrasadas, abertas: total - contagem.concluida };
}

function estadoDoConjunto({ total, abertas, contagem }) {
  if (!total) return { label: 'A conferir', tone: 'neutral' };
  if (contagem.aguardando_material) {
    return { label: 'Aguardando material', tone: 'orange' };
  }
  return abertas
    ? { label: abertas + ' em aberto', tone: 'royal' }
    : { label: 'Montagem a conferir', tone: 'sky' };
}

function BarraAtividades({ resumo, legenda = false }) {
  const segmentos = Object.entries(STATUS).map(([status, meta]) => ({
    status, ...meta, quantidade: resumo.contagem[status]
  }));
  const descricao = segmentos.map(({ label, quantidade }) => quantidade + ' ' + label.toLowerCase()).join(', ');

  return (
    <>
      <span
        role="img"
        aria-label={resumo.total ? descricao : 'Nenhuma atividade vinculada visível'}
        className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
      >
        {segmentos.filter(({ quantidade }) => quantidade > 0).map(({ status, cor, quantidade }) => (
          <span key={status} className={cor} style={{ width: (100 * quantidade / resumo.total) + '%' }} />
        ))}
      </span>
      {legenda && (
        <ul className="grid grid-cols-1 gap-x-4 gap-y-1.5 text-xs text-slate-700 min-[420px]:grid-cols-2 xl:grid-cols-4">
          {segmentos.map(({ status, label, cor, quantidade }) => (
            <li key={status} className="flex items-center gap-2">
              <span aria-hidden="true" className={cn('size-2.5 shrink-0 rounded-full', cor)} />
              <span><strong className="tabular-nums">{quantidade}</strong> {label}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function posicaoNoMapa(x, y) {
  return {
    x: Math.round(Math.max(4, Math.min(96, x)) * 10) / 10,
    y: Math.round(Math.max(7, Math.min(93, y)) * 10) / 10
  };
}

const MOVIMENTOS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export function AssemblyView({ atividades, onOpenActivity }) {
  const [pinos, setPinos] = useState(REFERENCIAS);
  const [regiaoId, setRegiaoId] = useState(null);
  const [opacidade, setOpacidade] = useState(100);
  const [podeEditar, setPodeEditar] = useState(false);
  const [statusMapa, setStatusMapa] = useState('carregando');
  const [rascunho, setRascunho] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState('');
  const [conflito, setConflito] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    apiListPinosMontagem(controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(res?.pinos)) throw new Error('Resposta inválida.');
        setPinos(res.pinos);
        setPodeEditar(Boolean(res.podeEditar));
        setStatusMapa('pronto');
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatusMapa('indisponivel');
      });
    return () => controller.abort();
  }, []);

  const hoje = getCurrentLocalIso();
  const atividadesPorId = new Map(atividades.map((atividade) => [atividade.id, atividade]));
  const regioes = pinos.map((pino) => {
    const vinculadas = [...new Set(pino.atividadeIds)].map((id) => atividadesPorId.get(id)).filter(Boolean);
    return { ...pino, atividades: vinculadas, resumo: resumirAtividades(vinculadas, hoje) };
  });
  const unicas = new Map(regioes.flatMap((regiao) => regiao.atividades.map((atividade) => [atividade.id, atividade])));
  const geral = resumirAtividades([...unicas.values()], hoje);
  const conjuntosSemDados = regioes.filter((regiao) => !regiao.resumo.total).length;
  const selecionada = regioes.find((regiao) => regiao.id === regiaoId);
  const versaoAtual = conflito && pinos.find((pino) => pino.id === rascunho?.id)?.versao;
  const zoom = 2.1;
  const foco = rascunho ? null : selecionada;
  const transform = foco
    ? 'translate(' + (50 - foco.x) * zoom + '%, ' + (50 - foco.y) * zoom + '%) scale(' + zoom + ')'
    : 'none';

  function selecionarRegiao(regiao) {
    setRegiaoId(regiao.id);
    setOpacidade(35);
  }

  function abrirEdicao(pino) {
    setMensagem('');
    setConflito(false);
    setRascunho(pino
      ? { id: pino.id, nome: pino.nome, x: pino.x, y: pino.y, versao: pino.versao }
      : { id: crypto.randomUUID(), nome: '', atividadeId: '', x: null, y: null });
  }

  function moverPrevia(event) {
    const direcao = MOVIMENTOS[event.key];
    if (!direcao) return;
    event.preventDefault();
    const [dx, dy] = direcao;
    setRascunho((atual) => ({ ...atual, ...posicaoNoMapa((atual.x ?? 50) + dx, (atual.y ?? 50) + dy) }));
  }

  async function salvar(event) {
    event.preventDefault();
    if (salvando || conflito || rascunho.x === null || !rascunho.nome.trim()) return;
    setMensagem('');
    setSalvando(true);
    try {
      const { pino } = await apiSavePinoMontagem(rascunho);
      setPinos((atuais) => atuais.some((item) => item.id === pino.id)
        ? atuais.map((item) => item.id === pino.id ? pino : item)
        : [...atuais, pino]);
      setRascunho(null);
      selecionarRegiao(pino);
      setMensagem('Pino salvo no mapa da equipe.');
    } catch (erro) {
      setMensagem(erro.message || 'Não foi possível salvar. A posição escolhida continua no formulário.');
      if (erro.status === 409) {
        setConflito(true);
        try {
          const atual = await apiListPinosMontagem();
          setPinos(atual.pinos);
        } catch {
          // Mantém a última versão carregada e o rascunho.
        }
      }
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section className="min-w-0 space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">Montagem do Poraquê</h1>
          <p className="mt-1 text-sm text-slate-600">Localize os conjuntos e confira o que falta para montar.</p>
        </div>
        {podeEditar && !rascunho && (
          <Button variant="primary" onClick={() => abrirEdicao(null)}>
            <Plus className="size-4" aria-hidden="true" /> Adicionar pino
          </Button>
        )}
      </header>

      <Card className="space-y-3 border-blue-100">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Status geral da embarcação</h2>
            <p className="mt-0.5 text-xs text-slate-600">Atividades vinculadas ao mapa e visíveis para seu perfil.</p>
          </div>
          {geral.atrasadas > 0 && <Badge tone="rose">{geral.atrasadas} em atraso</Badge>}
        </div>
        <p className="text-sm text-slate-700">
          <strong className="text-xl tabular-nums text-slate-900">
            {geral.contagem.concluida} de {geral.total}
          </strong>{' '}
          atividades concluídas
        </p>
        <BarraAtividades resumo={geral} legenda />
        <p className="text-xs text-slate-600">
          {conjuntosSemDados > 0 && <>A conferir em {conjuntosSemDados} de {regioes.length} conjuntos. </>}
          A prontidão física da embarcação precisa de confirmação da equipe.
        </p>
      </Card>

      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
        <Card className="min-w-0 overflow-hidden border-blue-100 p-3 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 aria-live="polite" className="text-sm font-semibold text-slate-900">
              {rascunho ? 'Posicionar pino' : selecionada?.nome || 'Vista superior'}
            </h2>
            {foco && (
              <Button variant="secondary" size="sm" className="min-h-11 whitespace-normal" onClick={() => { setRegiaoId(null); setOpacidade(100); }}>
                <Maximize className="size-4 shrink-0" aria-hidden="true" /> Ver embarcação inteira
              </Button>
            )}
          </div>
          <div
            className="relative isolate aspect-[21/10] overflow-hidden rounded-xl border border-blue-400/35 bg-[#071226] [background-image:radial-gradient(circle_at_50%_48%,#143c66_0%,transparent_62%),radial-gradient(#6db8f270_1px,transparent_1px)] [background-size:100%_100%,16px_16px]"
          >
            <div className="pointer-events-none absolute inset-0 transition-transform duration-500 ease-out motion-reduce:transition-none" style={{ transform }}>
              <img src={casco} alt="Vista superior do modelo do catamarã Poraquê" draggable={false} className="absolute inset-0 size-full object-contain drop-shadow-[0_9px_15px_#0007]" />
              <img src={placas} alt="" draggable={false} style={{ opacity: opacidade / 100 }} className="absolute inset-0 size-full object-contain transition-opacity duration-300 motion-reduce:transition-none" />
            </div>
            {!foco && !rascunho && regioes.map((regiao, index) => (
              <button
                key={regiao.id}
                type="button"
                aria-label={'Ampliar região: ' + regiao.nome}
                title={regiao.nome}
                className="absolute grid size-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-2 border-sky-200 bg-blue-700 text-sm font-bold text-white shadow-[0_0_18px_#3fb0fe99] transition-colors hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                style={{ left: regiao.x + '%', top: regiao.y + '%' }}
                onClick={() => selecionarRegiao(regiao)}
              >
                {index + 1}
              </button>
            ))}
            {rascunho && (
              <>
                <button
                  type="button"
                  aria-label="Escolher posição do pino com toque, clique ou setas"
                  aria-describedby="ajuda-posicao"
                  className="absolute inset-0 size-full cursor-crosshair focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-white"
                  onKeyDown={moverPrevia}
                  onClick={(event) => {
                    const box = event.currentTarget.getBoundingClientRect();
                    const posicao = event.detail === 0
                      ? { x: 50, y: 50 }
                      : posicaoNoMapa((event.clientX - box.left) * 100 / box.width, (event.clientY - box.top) * 100 / box.height);
                    setRascunho((atual) => ({ ...atual, ...posicao }));
                  }}
                />
                {rascunho.x !== null && (
                  <span aria-hidden="true" className="pointer-events-none absolute grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-orange-700 text-white"
                    style={{ left: rascunho.x + '%', top: rascunho.y + '%' }}>
                    <Crosshair className="size-5" />
                  </span>
                )}
              </>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-slate-50 px-3 py-2">
            <label htmlFor="opacidade-placas" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
              <Layers className="size-4" aria-hidden="true" /> Opacidade das placas
            </label>
            <span className="ml-auto text-xs font-semibold tabular-nums text-slate-700">{opacidade}%</span>
            <input id="opacidade-placas" aria-valuetext={opacidade + '%'} type="range" min={0} max={100} step={5} value={opacidade}
              className="min-h-8 w-full accent-[#024ED7]" onChange={(event) => setOpacidade(Number(event.target.value))} />
          </div>
          {statusMapa === 'indisponivel' && <p role="status" className="mt-2 text-xs text-slate-600">Mapa de referência. O servidor de pinos está indisponível.</p>}
          {rascunho && <p id="ajuda-posicao" className="mt-2 text-xs text-slate-600">Toque no desenho ou use as setas para escolher a posição. Confira a marca laranja antes de salvar.</p>}
        </Card>

        <Card className="min-w-0 space-y-3">
          {mensagem && <p role="status" className="rounded-lg border border-blue-100 bg-blue-50 p-2.5 text-sm text-slate-800">{mensagem}</p>}
          {rascunho ? (
            <form onSubmit={salvar} className="space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">{rascunho.versao ? 'Reposicionar pino' : 'Novo pino'}</h2>
              <div>
                <label htmlFor="nome-pino" className={LABEL_CLASS}>Nome do conjunto</label>
                <input id="nome-pino" required maxLength={80} readOnly={Boolean(rascunho.versao)} value={rascunho.nome} className={INPUT_CLASS}
                  onChange={(event) => setRascunho((atual) => ({ ...atual, nome: event.target.value }))} />
              </div>
              {!rascunho.versao && (
                <div>
                  <label htmlFor="atividade-pino" className={LABEL_CLASS}>Atividade vinculada (opcional)</label>
                  <select id="atividade-pino" className={INPUT_CLASS} value={rascunho.atividadeId}
                    onChange={(event) => setRascunho((atual) => ({ ...atual, atividadeId: event.target.value }))}>
                    <option value="">Selecionar atividade</option>
                    {atividades.map((atividade) => <option key={atividade.id} value={atividade.id}>{atividade.codigo} · {atividade.titulo}</option>)}
                  </select>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" type="submit" className="min-h-11" disabled={salvando || conflito || rascunho.x === null}>
                  {salvando ? 'Salvando…' : 'Salvar pino'}
                </Button>
                <Button variant="ghost" className="min-h-11" disabled={salvando} onClick={() => { setRascunho(null); setMensagem(''); }}>Cancelar</Button>
              </div>
              {versaoAtual && versaoAtual !== rascunho.versao && (
                <Button variant="secondary" className="min-h-11 whitespace-normal" onClick={() => {
                  setRascunho((atual) => ({ ...atual, versao: versaoAtual }));
                  setConflito(false);
                  setMensagem('Posição mantida no formulário. Confirme para salvar sobre a versão atual.');
                }}>
                  Manter minha posição
                </Button>
              )}
            </form>
          ) : (
            <>
              <h2 className="text-sm font-semibold text-slate-900">Status por conjunto</h2>
              {regioes.map((regiao, index) => {
                const estado = estadoDoConjunto(regiao.resumo);
                return (
                  <button
                    key={regiao.id}
                    type="button"
                    aria-pressed={regiao.id === regiaoId}
                    onClick={() => { selecionarRegiao(regiao); setMensagem(''); }}
                    className={cn(
                      'group flex min-h-11 w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-lg border p-2.5 text-left text-sm font-medium transition-colors motion-reduce:transition-none',
                      regiao.id === regiaoId ? 'border-sky-400 bg-blue-50 text-[#024ED7] shadow-[0_0_12px_#3fb0fe30]' : 'border-slate-200 hover:border-sky-300 hover:bg-slate-50'
                    )}
                  >
                    <span className="inline-flex min-w-0 items-center gap-2">
                      <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-blue-100 text-xs font-bold text-blue-800">{index + 1}</span>
                      <span className="wrap-anywhere">{regiao.nome}</span>
                    </span>
                    <Badge tone={estado.tone}>{estado.label}</Badge>
                    <span className="w-full space-y-1.5">
                      <BarraAtividades resumo={regiao.resumo} />
                      <span className="block text-xs font-normal text-slate-600">
                        {regiao.resumo.total
                          ? regiao.resumo.contagem.concluida + ' de ' + regiao.resumo.total + ' concluídas'
                          : 'Sem atividades vinculadas visíveis'}
                      </span>
                    </span>
                  </button>
                );
              })}
              <AnimatePresence initial={false} mode="wait">
                {selecionada && (
                  <motion.div key={selecionada.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}
                    className="space-y-2 border-t border-slate-200 pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">Atividades vinculadas</h3>
                      {podeEditar && selecionada.podeMover && (
                        <Button variant="secondary" size="sm" className="min-h-11" onClick={() => abrirEdicao(selecionada)}>
                          <MapPin className="size-4" aria-hidden="true" /> Reposicionar
                        </Button>
                      )}
                    </div>
                    {selecionada.resumo.total > 0 && (
                      <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                        <BarraAtividades resumo={selecionada.resumo} legenda />
                        {selecionada.resumo.atrasadas > 0 && (
                          <Badge tone="rose">{selecionada.resumo.atrasadas} em atraso</Badge>
                        )}
                      </div>
                    )}
                    {selecionada.atividades.length === 0 && (
                      <p className="text-sm text-slate-600">Nenhuma atividade desta região está disponível para seu perfil.</p>
                    )}
                    {[...selecionada.atividades].sort((a, b) =>
                      Number(a.status === 'concluida') - Number(b.status === 'concluida') ||
                      (a.prazo || '9999').localeCompare(b.prazo || '9999')
                    ).map((atividade) => {
                      const estado = STATUS[atividade.status] || STATUS.a_fazer;
                      return (
                        <button key={atividade.id} type="button" onClick={() => onOpenActivity(atividade.id)}
                          className="w-full cursor-pointer space-y-1.5 rounded-lg border border-slate-200 p-2.5 text-left hover:border-blue-400">
                          <span className="flex items-start justify-between gap-2 text-sm font-medium text-slate-900">
                            <span className="min-w-0 wrap-anywhere">{atividade.codigo} · {atividade.titulo}</span>
                            <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-[#024ED7]" aria-hidden="true" />
                          </span>
                          <span className="block text-xs text-slate-600">
                            {atividade.responsavel || 'Responsável a definir'} · {atividade.prazo ? formatDateShort(atividade.prazo) : 'Sem prazo'}
                          </span>
                          <span className="flex flex-wrap items-center gap-1.5">
                            <Badge tone={estado.tone}>{estado.label}</Badge>
                            <ActivitySectorTags activity={atividade} />
                          </span>
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}
        </Card>
      </div>
    </section>
  );
}
