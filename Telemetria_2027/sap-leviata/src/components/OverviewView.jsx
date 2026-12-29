import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  ClipboardList,
  Lock,
  Package,
  ShoppingCart,
  Users
} from 'lucide-react';
import { Badge, Card } from './Ui';
import { addDaysIso, formatCurrency, formatDateShort, getCurrentLocalIso } from '../lib/cn';
import { isCapitao, isGestaoSetor, podeVerRegistro } from '../lib/permissions';

const STATUS_META = {
  a_fazer: { label: 'A fazer', tone: 'neutral' },
  em_andamento: { label: 'Em andamento', tone: 'royal' },
  aguardando_material: { label: 'Aguardando material', tone: 'orange' },
  concluida: { label: 'Concluída', tone: 'emerald' }
};

function ScopeBadge({ registro }) {
  if (registro.visibilidade === 'subsetor') {
    return (
      <Badge tone="violet">
        <Lock className="h-3 w-3" />
        Exclusivo: {registro.subsetor}
      </Badge>
    );
  }
  if (registro.visibilidade === 'equipe') {
    return <Badge tone="orange">Toda a equipe</Badge>;
  }
  return (
    <Badge tone="neutral">
      <Users className="h-3 w-3" />
      Setor
    </Badge>
  );
}

export function OverviewView({ currentUser, visiveis, conflitos, refDate = null, onNavigate, onOpenRecord }) {
  const today = refDate || getCurrentLocalIso();
  const ehCapitao = isCapitao(currentUser);
  const gerenciaSetor = isGestaoSetor(currentUser);
  const openRecord = (view, id = null) => (onOpenRecord ? onOpenRecord(view, id) : onNavigate(view));
  const minhasAtividades = ehCapitao
    ? visiveis.atividades.filter((a) => a.status !== 'concluida')
    : visiveis.atividades.filter((a) => {
        if (a.responsaveisTodos && a.setorId === currentUser.setorId) return true;
        if (Array.isArray(a.responsaveisIds) && a.responsaveisIds.includes(currentUser.id)) return true;
        if (a.responsavelId === currentUser.id) return true;
        return a.setorId === currentUser.setorId && (!currentUser.subsetor || !a.subsetor || a.subsetor === currentUser.subsetor);
      });
  const limiteDePrazo = addDaysIso(today, 7);
  const prazosQuePedemAtencao = gerenciaSetor
    ? visiveis.atividades
        .filter((atividade) =>
          atividade.setorId === currentUser.setorId &&
          atividade.status !== 'concluida' &&
          atividade.prazo &&
          atividade.prazo <= limiteDePrazo
        )
        .sort((a, b) => a.prazo.localeCompare(b.prazo) || (a.codigo || '').localeCompare(b.codigo || ''))
    : [];
  const atividadesEmDestaque = gerenciaSetor ? prazosQuePedemAtencao.slice(0, 5) : minhasAtividades;
  const tituloAtividades = gerenciaSetor
    ? 'Prazos que exigem atenção'
    : ehCapitao ? 'Atividades em aberto' : 'Minhas atividades';
  const proximosCompromissos = visiveis.eventos
    .filter((ev) => !ev.cancelada && (ev.fim || ev.inicio) >= today)
    .slice(0, 5);
  const encaminhamentosAbertos = visiveis.atas
    .filter((ata) => podeVerRegistro(currentUser, ata))
    .flatMap((ata) =>
      ata.encaminhamentos
        .filter((e) => !e.atividadeId)
        .map((e) => ({ ...e, ataId: ata.id, ataCodigo: ata.codigo, ataTitulo: ata.titulo, visibilidade: ata.visibilidade, subsetor: ata.subsetor }))
    );
  const bloqueiosMaterial = visiveis.atividades.filter((a) => a.status === 'aguardando_material');
  const comprasAbertas = visiveis.compras.filter((c) => c.status !== 'entregue' && c.status !== 'recusada');

  return (
    <div className="space-y-6">
      <div className="portal-banner px-6 py-7 sm:px-9 sm:py-8">
        <div className="relative max-w-xl wrap-anywhere">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-blue-100">
            <span>{currentUser.setor}</span>
            {currentUser.subsetor && (
              <>
                <span aria-hidden="true">›</span>
                <span>{currentUser.subsetor}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{currentUser.cargo}</span>
          </div>
          <h1 className="mt-2.5 text-3xl font-bold tracking-tight sm:text-5xl">
            Olá, {currentUser.nome.split(' ')[0]}
          </h1>
          <button
            type="button"
            onClick={() => onNavigate('atividades')}
            className="mt-5 inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg bg-white px-4 text-sm font-bold text-[#024ED7] transition-colors hover:bg-blue-50"
          >
            Ver atividades
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-3 sm:gap-3">
        <div className="portal-stat">
          <ClipboardList className="size-10 shrink-0 rounded-xl bg-blue-50 p-2.5 text-[#024ED7]" aria-hidden="true" />
          <div>
            <p className="text-sm font-medium text-slate-600">{gerenciaSetor ? 'Prazos em atenção' : tituloAtividades}</p>
            <p className="text-xl font-bold tabular-nums">{gerenciaSetor ? prazosQuePedemAtencao.length : minhasAtividades.length}</p>
          </div>
        </div>
        <div className="portal-stat">
          <Package className="size-10 shrink-0 rounded-xl bg-orange-50 p-2.5 text-orange-700" aria-hidden="true" />
          <div><p className="text-sm font-medium text-slate-600">Aguardando material</p><p className="text-xl font-bold tabular-nums">{bloqueiosMaterial.length}</p></div>
        </div>
        <div className="portal-stat">
          <CalendarDays className="size-10 shrink-0 rounded-xl bg-blue-50 p-2.5 text-[#024ED7]" aria-hidden="true" />
          <div><p className="text-sm font-medium text-slate-600">Conflitos de agenda</p><p className="text-xl font-bold tabular-nums">{conflitos.length}</p></div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <Card className="lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-slate-900">{tituloAtividades}</h2>
            <button
              type="button"
              onClick={() => onNavigate('atividades')}
              className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-[#024ED7] hover:underline cursor-pointer"
            >
              Ver quadro
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {gerenciaSetor && (
            <p className="mb-3 text-xs text-slate-500">
              Atrasadas ou com vencimento nos próximos 7 dias.
              {prazosQuePedemAtencao.length > atividadesEmDestaque.length &&
                ` Exibindo as ${atividadesEmDestaque.length} primeiras por data de vencimento.`}
            </p>
          )}

          {atividadesEmDestaque.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-200 py-8 text-center text-sm text-slate-400">
              {gerenciaSetor
                ? 'Nenhum prazo vencido ou a vencer nos próximos 7 dias no seu setor.'
                : 'Nenhuma atividade atribuída ao seu subsetor no momento.'}
            </p>
          ) : (
            <div className="space-y-2.5">
              {atividadesEmDestaque.map((at) => {
                const st = STATUS_META[at.status] || STATUS_META.a_fazer;
                return (
                  <button
                    key={at.id}
                    type="button"
                    onClick={() => openRecord('atividades', at.id)}
                    className="w-full text-left flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:flex-row sm:items-center sm:justify-between hover:border-[#024ED7]/40 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-tech text-[11px] text-slate-600">
                          {at.codigo}
                        </span>
                        <ScopeBadge registro={at} />
                      </div>
                      <p className="text-sm font-semibold text-slate-900">{at.titulo}</p>
                      <p className="text-xs text-slate-500">
                        Responsável: <span className="text-slate-700 font-medium">{at.responsavel}</span>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono-tech text-xs text-slate-500">
                        {formatDateShort(at.prazo)}
                      </span>
                      {gerenciaSetor && (
                        <Badge tone={at.prazo < today ? 'rose' : 'sky'}>
                          {at.prazo < today ? 'Atrasada' : at.prazo === today ? 'Vence hoje' : 'Prazo próximo'}
                        </Badge>
                      )}
                      <Badge tone={st.tone}>{st.label}</Badge>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-[#024ED7]" />
              <h2 className="text-base font-semibold text-slate-900">Próximos compromissos</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('calendario')}
              className="text-xs font-medium text-[#024ED7] hover:underline cursor-pointer"
            >
              Calendário
            </button>
          </div>

          <div className="space-y-2.5">
            {proximosCompromissos.length === 0 ? (
              <p className="text-xs text-slate-400 py-3">Nenhum compromisso futuro agendado.</p>
            ) : (
              proximosCompromissos.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => openRecord('calendario', ev.id)}
                  className="w-full text-left rounded-lg border border-slate-200/80 bg-slate-50/70 p-3 space-y-1.5 hover:border-[#024ED7]/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <ScopeBadge registro={ev} />
                    <span className="font-mono-tech text-[11px] text-slate-500">
                      {formatDateShort(ev.inicio)}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-900 leading-snug">{ev.titulo}</p>
                </button>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Segundo bloco: Encaminhamentos de atas, Bloqueios por material e Compras */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-[#024ED7]" />
              <h2 className="text-sm font-semibold text-slate-900">Encaminhamentos de atas</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('atas')}
              className="text-xs font-medium text-[#024ED7] hover:underline cursor-pointer"
            >
              Atas
            </button>
          </div>

          {encaminhamentosAbertos.length === 0 ? (
            <p className="text-xs text-slate-400 py-3">Todos os encaminhamentos já viraram cartão.</p>
          ) : (
            <div className="space-y-2.5">
              {encaminhamentosAbertos.map((enc) => (
                <button
                  key={enc.id}
                  type="button"
                  onClick={() => openRecord('atas', enc.ataId)}
                  className="w-full text-left rounded-lg border border-slate-100 bg-slate-50 p-3 hover:border-[#024ED7]/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tech text-[10px] text-[#024ED7]">
                      {enc.ataCodigo}
                    </span>
                    <span className="font-mono-tech text-[10px] text-slate-400">
                      {formatDateShort(enc.prazo)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-800">{enc.texto}</p>
                  <p className="mt-1 text-[11px] text-slate-500">{enc.responsavel}</p>
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-[#FF6705]" />
              <h2 className="text-sm font-semibold text-slate-900">Bloqueios por material</h2>
            </div>
          </div>

          {bloqueiosMaterial.length === 0 && conflitos.length === 0 ? (
            <p className="text-xs text-slate-400 py-3">Nenhum bloqueio ativo no seu setor.</p>
          ) : (
            <div className="space-y-2.5">
              {conflitos.map((c) => (
                <div
                  key={c.id}
                  className="rounded-lg border border-orange-200 bg-orange-50/70 p-3 space-y-1"
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#C2410C]">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Conflito com provas
                  </div>
                  <p className="text-xs font-medium text-slate-900">{c.teste.titulo}</p>
                  <p className="text-[11px] text-slate-600">{c.academico.titulo}</p>
                </div>
              ))}
              {bloqueiosMaterial.map((at) => (
                <button
                  key={at.id}
                  type="button"
                  onClick={() => openRecord('atividades', at.id)}
                  className="w-full text-left rounded-lg border border-orange-200 bg-orange-50/50 p-3 hover:border-orange-300 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tech text-[10px] text-[#C2410C]">{at.codigo}</span>
                    <Badge tone="orange">Aguardando</Badge>
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-900">{at.titulo}</p>
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-4 w-4 text-[#024ED7]" />
              <h2 className="text-sm font-semibold text-slate-900">Compras em acompanhamento</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('compras')}
              className="text-xs font-medium text-[#024ED7] hover:underline cursor-pointer"
            >
              Ver compras
            </button>
          </div>

          {comprasAbertas.length === 0 ? (
            <p className="text-xs text-slate-400 py-3">Nenhuma compra pendente visível.</p>
          ) : (
            <div className="space-y-2.5">
              {comprasAbertas.map((cmp) => (
                <button
                  key={cmp.id}
                  type="button"
                  onClick={() => onNavigate('compras')}
                  className="w-full text-left rounded-lg border border-slate-100 bg-slate-50 p-3 hover:border-[#024ED7]/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={cmp.status === 'aguardando_aprovacao' ? 'orange' : 'sky'}>
                      {cmp.status === 'aguardando_aprovacao' ? 'Aguard. aprovação' : `${cmp.quantidadeRecebida}/${cmp.quantidadeTotal} receb.`}
                    </Badge>
                    <span className="font-mono-tech text-xs font-semibold text-slate-900">
                      {formatCurrency(cmp.valorTotal)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-medium text-slate-800">{cmp.item}</p>
                </button>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
