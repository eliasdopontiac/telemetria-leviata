import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flag,
  Layers,
  Link2
} from 'lucide-react';
import { Badge, Button, Card, INPUT_CLASS, LABEL_CLASS, Modal } from './Ui';
import { SharedDeliveryCard } from './SharedDeliveryCard';
import { formatDateFull, formatDateShort } from '../lib/cn';

function SectorProgress({ setor }) {
  const reduceMotion = useReducedMotion();
  const statuses = [
    { label: 'Concluídas', count: setor.concluidas, color: 'bg-emerald-600' },
    { label: 'Em andamento', count: setor.emAndamento, color: 'bg-[#024ED7]' },
    { label: 'Aguardando material', count: setor.bloqueadas, color: 'bg-orange-600' },
    { label: 'A fazer', count: setor.total - setor.concluidas - setor.emAndamento - setor.bloqueadas, color: 'bg-slate-400' }
  ];

  if (setor.total === 0) {
    return <p className="text-sm text-slate-600">Nenhuma atividade registrada.</p>;
  }

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
        <motion.div
          className="flex h-2.5 origin-left"
          initial={reduceMotion ? false : { scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true }}
          transition={{ duration: reduceMotion ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          {statuses.filter(({ count }) => count > 0).map(({ label, count, color }) => (
            <span key={label} className={color} style={{ flex: count }} />
          ))}
        </motion.div>
      </div>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs text-slate-700">
        {statuses.map(({ label, count, color }) => (
          <li key={label} className="flex items-center gap-2">
            <span className={`size-2 shrink-0 rounded-full ${color}`} aria-hidden="true" />
            <span>{label}</span>
            <strong className="tabular-nums">{count}</strong>
          </li>
        ))}
      </ul>
      {setor.atrasadas > 0 && (
        <Badge tone="orange">
          <AlertTriangle className="size-3" aria-hidden="true" />
          {setor.atrasadas} {setor.atrasadas === 1 ? 'atividade em atraso' : 'atividades em atraso'}
        </Badge>
      )}
    </div>
  );
}

export function ProjectView({
  state,
  resumoProjeto,
  currentUser,
  isBusy = false,
  onUpdateEtapa,
  onEditActivity,
  onNavigate
}) {
  const [expandedSetor, setExpandedSetor] = useState(null);
  const [prazoModalAt, setPrazoModalAt] = useState(null);
  const [novoPrazo, setNovoPrazo] = useState('');
  const [motivo, setMotivo] = useState('');

  const caixaEletrica = state.entregasCompartilhadas[0];
  const decisoesDiretoria = state.diretoria.pautas.flatMap((p) =>
    p.encaminhamentos.map((enc) => ({ ...enc, pautaCodigo: p.codigo }))
  );
  const bloqueadas = state.atividades.filter((a) => a.status === 'aguardando_material');

  return (
    <div className="space-y-6">
      <div className="portal-banner px-6 py-7 sm:px-9 sm:py-8">
        <div className="relative flex flex-wrap items-center gap-2 text-xs font-semibold text-blue-100">
          <span>{currentUser.setor}</span>
          <span className="text-slate-300">·</span>
          <span>{currentUser.cargo}</span>
        </div>
        <h1 className="relative mt-2.5 text-3xl font-bold tracking-tight sm:text-5xl">
          Visão do Projeto
        </h1>
      </div>

      {/* Próximos marcos */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Flag className="h-4 w-4 text-[#024ED7]" />
          <h2 className="text-base font-semibold text-slate-900">Próximos marcos</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {resumoProjeto.marcos.map((marco) => (
            <Card
              key={marco.id}
              className={
                marco.risco.emRisco
                  ? 'border-orange-300 bg-orange-50/40'
                  : 'border-slate-200 bg-white'
              }
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    {marco.risco.emRisco ? (
                      <Badge tone="orange">
                        <AlertTriangle className="h-3 w-3" />
                        Marco em risco
                      </Badge>
                    ) : (
                      <Badge tone="emerald">
                        <CheckCircle2 className="h-3 w-3" />
                        No prazo
                      </Badge>
                    )}
                    <span className="font-mono-tech text-xs text-slate-500">
                      {formatDateFull(marco.data)}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-semibold text-slate-900">{marco.titulo}</h3>
                  <p className="mt-1 text-xs text-slate-600">{marco.descricao}</p>
                  <p className="mt-2 text-xs text-slate-500">Responsável: {marco.responsavel}</p>
                </div>
              </div>

              {marco.risco.emRisco && (
                <div className="mt-3 rounded-lg border border-orange-200 bg-white px-3 py-2 text-xs text-[#C2410C]">
                  <strong>Dependência crítica:</strong> {marco.risco.motivo}
                </div>
              )}
            </Card>
          ))}
        </div>
      </div>

      {/* Andamento por setor e subsetor */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-[#024ED7]" />
          <h2 className="text-base font-semibold text-slate-900">Andamento por setor</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {resumoProjeto.setores.map((setor) => {
            const open = expandedSetor === setor.id;
            return (
              <Card key={setor.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">{setor.nome}</h3>
                    <p className="text-xs text-slate-600">{setor.total} {setor.total === 1 ? 'atividade' : 'atividades'}</p>
                  </div>
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setExpandedSetor(open ? null : setor.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Subsetores
                    {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </button>
                </div>

                <SectorProgress setor={setor} />

                {open && (
                  <div className="border-t border-slate-100 pt-3 space-y-2">
                    {setor.subsetores.map((sub) => (
                      <div
                        key={sub.nome}
                        className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg bg-slate-50 px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-slate-800">{sub.nome}</span>
                        <span className="text-slate-600">
                          {sub.emAndamento} em andamento · {sub.bloqueadas} bloqueadas · {sub.concluidas} concluídas
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>

      {/* Entrega compartilhada (somente leitura para o Capitão) */}
      {caixaEletrica && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-[#024ED7]" />
            <h2 className="text-base font-semibold text-slate-900">
              Bloqueios e entregas compartilhadas
            </h2>
          </div>
          <SharedDeliveryCard
            entrega={caixaEletrica}
            currentUser={currentUser}
            onUpdateEtapa={onUpdateEtapa}
            marcoData="2027-01-20"
          />
        </div>
      )}

      {/* Bloqueios de atividade com ajuste rápido de prazo pelo Capitão */}
      {bloqueadas.length > 0 && (
        <Card className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">Atividades bloqueadas</h2>
            <button
              type="button"
              onClick={() => onNavigate?.('atividades')}
              className="text-xs font-medium text-[#024ED7] hover:underline cursor-pointer"
            >
              Abrir todas
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {bloqueadas.map((at) => (
              <div
                key={at.id}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    <span className="font-mono-tech text-xs text-slate-400 mr-2">{at.codigo}</span>
                    {at.titulo}
                  </p>
                  <p className="text-xs text-slate-500">
                    {at.subsetor} · {at.responsavel} · prazo {formatDateShort(at.prazo)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setPrazoModalAt(at);
                      setNovoPrazo(at.prazo || '');
                      setMotivo('');
                    }}
                  >
                    <CalendarClock className="h-3.5 w-3.5" />
                    Alterar prazo
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Decisões da Diretoria */}
      <Card className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Decisões da Diretoria</h2>
        <div className="divide-y divide-slate-100">
          {decisoesDiretoria.map((dec) => (
            <div
              key={dec.id}
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
            >
              <div>
                <p className="text-sm font-medium text-slate-900">{dec.texto}</p>
                <p className="text-xs text-slate-500">
                  {dec.pautaCodigo} · {dec.responsavel} · prazo {formatDateShort(dec.prazo)}
                </p>
              </div>
              <Badge
                tone={
                  dec.status === 'concluida'
                    ? 'emerald'
                    : dec.status === 'em_andamento'
                      ? 'royal'
                      : 'orange'
                }
              >
                {dec.status === 'concluida'
                  ? 'Concluída'
                  : dec.status === 'em_andamento'
                    ? 'Em andamento'
                    : 'Pendente'}
              </Badge>
            </div>
          ))}
        </div>
      </Card>

      <Modal
        open={Boolean(prazoModalAt)}
        onClose={() => setPrazoModalAt(null)}
        title="Alterar prazo (Capitão)"
        subtitle={prazoModalAt ? `${prazoModalAt.codigo} — ${prazoModalAt.titulo}` : ''}
      >
        {prazoModalAt && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onEditActivity?.(prazoModalAt.id, { prazo: novoPrazo, motivo });
              setPrazoModalAt(null);
            }}
            className="space-y-4"
          >
            <div>
              <label className={LABEL_CLASS}>Novo prazo</label>
              <input
                type="date"
                required
                className={INPUT_CLASS}
                value={novoPrazo}
                onChange={(e) => setNovoPrazo(e.target.value)}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Motivo da alteração</label>
              <input
                required
                className={INPUT_CLASS}
                placeholder="Ex.: Ajuste de janela do teste na água"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setPrazoModalAt(null)}>
                Cancelar
              </Button>
              <Button type="submit" variant="primary" disabled={isBusy}>
                Salvar prazo
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
