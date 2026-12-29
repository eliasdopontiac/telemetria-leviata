import React from 'react';
import { ArrowRight, CheckCircle2, Clock, Link2, Lock } from 'lucide-react';
import { podeEditarEtapaEntrega } from '../lib/permissions';
import { Badge, Card, INPUT_CLASS } from './Ui';
import { cn, formatDateShort } from '../lib/cn';

const STATUS_META = {
  concluida: { label: 'Concluída', tone: 'emerald' },
  em_andamento: { label: 'Em andamento', tone: 'royal' },
  a_fazer: { label: 'Liberada', tone: 'sky' },
  bloqueada: { label: 'Aguardando etapa anterior', tone: 'orange' }
};

function dayIndex(iso) {
  if (!iso) return 1;
  const [, , d] = iso.split('-').map(Number);
  return Math.max(1, Math.min(31, d || 1));
}

export function SharedDeliveryCard({
  entrega,
  currentUser,
  onUpdateEtapa,
  marcoData = '2027-01-20'
}) {
  const minDay = 4;
  const maxDay = 24;
  const span = maxDay - minDay;
  const marcoPct = Math.min(100, Math.max(0, ((dayIndex(marcoData) - minDay) / span) * 100));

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
        <div className="flex flex-wrap gap-1.5 shrink-0">
          <Badge tone="neutral">Mecânica Naval</Badge>
          <Badge tone="neutral">Elétrica Embarcada</Badge>
        </div>
      </div>

      {/* Cronograma estilo Gantt simplificado */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-[11px] text-slate-500">
          <span className="font-semibold uppercase tracking-wider">Cronograma de etapas</span>
          <span className="font-mono-tech text-[#FF6705]">
            Marco: Teste na água ({formatDateShort(marcoData)})
          </span>
        </div>

        <div className="space-y-2">
          {entrega.etapas.map((etapa) => {
            const st = STATUS_META[etapa.status] || STATUS_META.a_fazer;
            const startPct = Math.max(0, ((dayIndex(etapa.inicio) - minDay) / span) * 100);
            const endPct = Math.min(100, ((dayIndex(etapa.fim) - minDay) / span) * 100);
            const widthPct = Math.max(4, endPct - startPct);
            const podeEditar = podeEditarEtapaEntrega(currentUser, etapa);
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
                    title={`Marco: ${formatDateShort(marcoData)}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Requisitos compartilhados */}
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
    </Card>
  );
}
