import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, Link2, Lock, Plus, Trash2 } from 'lucide-react';
import { getSetorById, SETORES_OFICIAIS } from '../data/estruturaEquipe';
import { podeEditarEtapaEntrega, podeGerenciarEntregaCompartilhada } from '../lib/permissions';
import { Badge, Button, Card, INPUT_CLASS, LABEL_CLASS } from './Ui';
import { cn, computeTimelineScale, formatDateShort, getCurrentLocalIso } from '../lib/cn';

const STATUS_META = {
  concluida: { label: 'Concluída', tone: 'emerald' },
  em_andamento: { label: 'Em andamento', tone: 'royal' },
  a_fazer: { label: 'Liberada', tone: 'sky' },
  bloqueada: { label: 'Aguardando etapa anterior', tone: 'orange' }
};

export function SharedDeliveryCard({
  entrega,
  currentUser,
  isBusy = false,
  onUpdateEtapa,
  onAddEtapa,
  onRemoveEtapa,
  onDeleteEntrega,
  marcoData = null
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const setoresIds =
    Array.isArray(entrega.setoresEnvolvidos) && entrega.setoresEnvolvidos.length > 0
      ? entrega.setoresEnvolvidos
      : ['mecanica-naval', 'eletrica'];
  const today = getCurrentLocalIso();
  const [stageForm, setStageForm] = useState({
    titulo: '',
    setorResponsavel: setoresIds[0],
    responsavel: currentUser?.nome || '',
    inicio: today,
    fim: marcoData || today,
    dependeDe: ''
  });

  const podeGerir = podeGerenciarEntregaCompartilhada(currentUser);
  const marcoRef = marcoData || entrega.etapas?.[entrega.etapas.length - 1]?.fim || today;
  const scale = computeTimelineScale(
    [
      marcoRef,
      ...entrega.etapas.flatMap((e) => [e.inicio, e.fim])
    ].filter(Boolean),
    1
  );
  const marcoPct = scale.percentOf(marcoRef);

  async function handleAddStage(e) {
    e.preventDefault();
    if (!stageForm.titulo.trim()) return;
    const ok = await onAddEtapa?.(entrega.id, stageForm);
    if (!ok) return;
    setStageForm({
      titulo: '',
      setorResponsavel: setoresIds[0],
      responsavel: currentUser?.nome || '',
      inicio: today,
      fim: marcoRef,
      dependeDe: ''
    });
    setShowAdd(false);
  }

  return (
    <Card className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="royal">
              <Link2 className="h-3 w-3" />
              Entrega compartilhada
            </Badge>
            <span className="font-mono-tech text-xs text-slate-400">{entrega.codigo}</span>
          </div>
          <h3 className="mt-1.5 text-lg font-semibold text-slate-900">{entrega.titulo}</h3>
          <p className="mt-0.5 text-xs text-slate-500">{entrega.resumo}</p>
        </div>
        <div className="flex flex-col sm:items-end gap-2 shrink-0">
          <div className="flex flex-wrap gap-1.5">
            {setoresIds.map((sid) => (
              <Badge key={sid} tone="neutral">
                {getSetorById(sid)?.nome || sid}
              </Badge>
            ))}
          </div>
          {podeGerir && onDeleteEntrega && (
            <div className="flex items-center gap-1.5">
              {confirmDelete ? (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={isBusy}
                    className="text-red-600 hover:bg-red-50"
                    onClick={() => {
                      onDeleteEntrega(entrega.id);
                      setConfirmDelete(false);
                    }}
                  >
                    Confirmar exclusão
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
                    Cancelar
                  </Button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                  Excluir entrega
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Cronograma estilo Gantt simplificado */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <span className="font-semibold uppercase tracking-wider">Cronograma de etapas</span>
          <div className="flex items-center gap-3">
            <span className="font-mono-tech text-[#FF6705]">
              Marco: {formatDateShort(marcoRef)}
            </span>
            {podeGerir && onAddEtapa && (
              <Button variant="secondary" size="sm" onClick={() => setShowAdd((v) => !v)}>
                <Plus className="h-3.5 w-3.5" />
                Etapa
              </Button>
            )}
          </div>
        </div>

        {showAdd && onAddEtapa && (
          <form
            onSubmit={handleAddStage}
            className="rounded-lg border border-blue-200 bg-blue-50/40 p-3 space-y-2.5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className={LABEL_CLASS}>Título da etapa</label>
                <input
                  required
                  className={cn(INPUT_CLASS, 'py-1.5 text-xs')}
                  placeholder="Ex.: Testar vedação na bancada"
                  value={stageForm.titulo}
                  onChange={(e) => setStageForm({ ...stageForm, titulo: e.target.value })}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Setor responsável</label>
                <select
                  className={cn(INPUT_CLASS, 'py-1.5 text-xs')}
                  value={stageForm.setorResponsavel}
                  onChange={(e) => setStageForm({ ...stageForm, setorResponsavel: e.target.value })}
                >
                  {setoresIds.map((sid) => (
                    <option key={sid} value={sid}>
                      {getSetorById(sid)?.nome || SETORES_OFICIAIS.find((s) => s.id === sid)?.nome || sid}
                    </option>
                  ))}
                  <option value="ambos">Conjunta (todos os setores)</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <div>
                <label className={LABEL_CLASS}>Responsável</label>
                <input
                  className={cn(INPUT_CLASS, 'py-1.5 text-xs')}
                  value={stageForm.responsavel}
                  onChange={(e) => setStageForm({ ...stageForm, responsavel: e.target.value })}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Início</label>
                <input
                  type="date"
                  className={cn(INPUT_CLASS, 'py-1.5 text-xs')}
                  value={stageForm.inicio}
                  onChange={(e) => setStageForm({ ...stageForm, inicio: e.target.value })}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Fim</label>
                <input
                  type="date"
                  className={cn(INPUT_CLASS, 'py-1.5 text-xs')}
                  value={stageForm.fim}
                  onChange={(e) => setStageForm({ ...stageForm, fim: e.target.value })}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Depende de</label>
                <select
                  className={cn(INPUT_CLASS, 'py-1.5 text-xs')}
                  value={stageForm.dependeDe}
                  onChange={(e) => setStageForm({ ...stageForm, dependeDe: e.target.value })}
                >
                  <option value="">Sem dependência</option>
                  {entrega.etapas.map((et) => (
                    <option key={et.id} value={et.id}>
                      {et.ordem}. {et.titulo}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setShowAdd(false)}>
                Cancelar
              </Button>
              <Button type="submit" variant="primary" size="sm" disabled={isBusy}>
                Adicionar etapa
              </Button>
            </div>
          </form>
        )}

        <div className="space-y-2">
          {entrega.etapas.map((etapa) => {
            const st = STATUS_META[etapa.status] || STATUS_META.a_fazer;
            const { leftPct: startPct, widthPct } = scale.spanPercent(etapa.inicio, etapa.fim);
            const podeEditar = podeEditarEtapaEntrega(currentUser, etapa, entrega);
            const etapaAnterior = etapa.dependeDe
              ? entrega.etapas.find((e) => e.id === etapa.dependeDe)
              : null;

            return (
              <div
                key={etapa.id}
                className="rounded-lg border border-slate-200/80 bg-slate-50/60 p-3 space-y-2.5"
              >
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-tech text-[11px] font-semibold text-[#024ED7]">
                        {etapa.ordem}.
                      </span>
                      <span className="text-sm font-semibold text-slate-900">{etapa.titulo}</span>
                      <Badge tone={st.tone}>
                        {etapa.status === 'concluida' ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        {st.label}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {etapa.setorLabel} ({etapa.responsavel})
                      {etapaAnterior && (
                        <span className="inline-flex items-center gap-1 ml-2 text-slate-400">
                          <ArrowRight className="h-3 w-3" />
                          Depende de: {etapaAnterior.ordem}. {etapaAnterior.titulo}
                        </span>
                      )}
                    </p>
                  </div>

                  {/* Controles de atualização apenas para o setor responsável */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {podeEditar ? (
                      <>
                        <input
                          type="date"
                          aria-label={`Prazo de ${etapa.titulo}`}
                          value={etapa.fim}
                          onChange={(e) =>
                            onUpdateEtapa(entrega.id, etapa.id, { fim: e.target.value })
                          }
                          className={cn(INPUT_CLASS, 'w-auto py-1 text-xs font-mono-tech')}
                        />
                        <select
                          aria-label={`Status de ${etapa.titulo}`}
                          value={etapa.status}
                          onChange={(e) =>
                            onUpdateEtapa(entrega.id, etapa.id, { status: e.target.value })
                          }
                          className={cn(INPUT_CLASS, 'w-auto py-1 text-xs')}
                        >
                          <option value="bloqueada">Bloqueada</option>
                          <option value="a_fazer">Liberada</option>
                          <option value="em_andamento">Em andamento</option>
                          <option value="concluida">Concluída</option>
                        </select>
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                        <Lock className="h-3 w-3" />
                        Somente {etapa.setorLabel} edita
                      </span>
                    )}
                    {podeGerir && onRemoveEtapa && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onRemoveEtapa(entrega.id, etapa.id)}
                        aria-label={`Remover etapa ${etapa.titulo}`}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Barra Gantt relativa ao marco */}
                <div className="relative h-2.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                  <div
                    className={cn(
                      'absolute top-0 bottom-0 rounded-full transition-all duration-300',
                      etapa.status === 'concluida' && 'bg-emerald-500',
                      etapa.status === 'em_andamento' && 'bg-[#024ED7]',
                      etapa.status === 'a_fazer' && 'bg-[#3FB0FE]',
                      etapa.status === 'bloqueada' && 'bg-[#FF6705]'
                    )}
                    style={{ left: `${startPct}%`, width: `${widthPct}%` }}
                  />
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-[#FF6705]"
                    style={{ left: `${marcoPct}%` }}
                    title={`Marco: ${formatDateShort(marcoRef)}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Requisitos compartilhados */}
      {(entrega.requisitos || []).length > 0 && (
        <div className="rounded-lg border border-slate-200 bg-white p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Requisitos compartilhados da entrega
          </p>
          <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
            {entrega.requisitos.map((req, idx) => (
              <li key={idx}>{req}</li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
