import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lock,
  MapPin,
  Plus,
  Trash2,
  Users
} from 'lucide-react';
import { DIAS_SEMANA, getSetorById, TURNOS_SEMANA } from '../data/mockData';
import { isDiretoria } from '../lib/permissions';
import { Badge, Button, Card, INPUT_CLASS, LABEL_CLASS, Modal } from './Ui';
import { cn, formatDateFull, formatDateShort } from '../lib/cn';

const TIPO_META = {
  academico: { label: 'UEA / Acadêmico', tone: 'orange' },
  teste: { label: 'Teste Poraquê', tone: 'sky' },
  reuniao: { label: 'Reunião', tone: 'royal' },
  entrega: { label: 'Entrega', tone: 'emerald' }
};

const DISP_META = {
  livre: { label: 'Livre', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  ocupado: { label: 'Ocupado', cls: 'bg-orange-50 text-[#C2410C] border-orange-200' },
  nao_informado: { label: 'Não informado', cls: 'bg-slate-50 text-slate-400 border-slate-200' }
};

const RSVP_META = {
  confirmado: { label: 'Confirmado', tone: 'emerald' },
  recusado: { label: 'Recusado', tone: 'orange' },
  pendente: { label: 'A confirmar', tone: 'neutral' }
};

const NEXT_DISP = {
  nao_informado: 'livre',
  livre: 'ocupado',
  ocupado: 'nao_informado'
};

const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

function getDaysInMonth(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function getFirstWeekday(year, monthIndex) {
  return new Date(year, monthIndex, 1).getDay();
}

function isoOf(year, monthIndex, day) {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function CalendarView({
  currentUser,
  membros = [],
  state,
  visiveis,
  conflitos,
  isBusy = false,
  initialEventId = null,
  onClearInitialEvent,
  onCreateEvent,
  onUpdateAvailability,
  onAddException,
  onRemoveException,
  onScheduleMeeting,
  onRespondRsvp,
  onUpdateMeeting
}) {
  const [visao, setVisao] = useState('mes');
  const [year, setYear] = useState(2027);
  const [monthIndex, setMonthIndex] = useState(0);
  const [modalNovo, setModalNovo] = useState(false);
  const [modalReuniao, setModalReuniao] = useState(false);
  const [eventoSelecionadoId, setEventoSelecionadoId] = useState(initialEventId);
  const [subsetorDispFiltro, setSubsetorDispFiltro] = useState('Todos');
  const [turnoDispFiltro, setTurnoDispFiltro] = useState('tarde');
  const [excForm, setExcForm] = useState({ data: '2027-01-20', status: 'ocupado' });

  const setorInfo = getSetorById(currentUser.setorId);
  const subsetores = setorInfo ? setorInfo.subsetores : [];

  const membrosSetor = useMemo(
    () =>
      membros.filter(
        (m) => m.ativo !== false && m.setorId === currentUser.setorId
      ),
    [membros, currentUser.setorId]
  );

  const [form, setForm] = useState({
    titulo: '',
    tipo: 'reuniao',
    inicio: '2027-01-29',
    fim: '2027-01-29',
    visibilidade: 'setor',
    descricao: ''
  });

  const [reuniaoForm, setReuniaoForm] = useState({
    titulo: '',
    inicio: '2027-01-26',
    diaSemana: 'Ter',
    turno: 'tarde',
    duracao: '60 min',
    localOuLink: 'Sala Leviatã — EST/UEA',
    visibilidade: 'setor',
    participantes: membrosSetor.map((m) => m.id),
    descricao: ''
  });

  const [editMeeting, setEditMeeting] = useState({
    inicio: '',
    horario: '',
    duracao: '',
    localOuLink: '',
    ataId: ''
  });

  useEffect(() => {
    setReuniaoForm((prev) => ({
      ...prev,
      participantes: membrosSetor.map((m) => m.id)
    }));
  }, [currentUser.id, membrosSetor.length]);

  useEffect(() => {
    if (initialEventId) setEventoSelecionadoId(initialEventId);
  }, [initialEventId]);

  const eventoAtual = eventoSelecionadoId
    ? visiveis.eventos.find((e) => e.id === eventoSelecionadoId) || null
    : null;

  useEffect(() => {
    if (eventoAtual) {
      setEditMeeting({
        inicio: eventoAtual.inicio || '',
        horario: eventoAtual.horario || '',
        duracao: eventoAtual.duracao || '60 min',
        localOuLink: eventoAtual.localOuLink || '',
        ataId: eventoAtual.ataId || ''
      });
    }
  }, [eventoAtual?.id]);

  function navMonth(delta) {
    let nextMonth = monthIndex + delta;
    let nextYear = year;
    if (nextMonth < 0) {
      nextMonth = 11;
      nextYear -= 1;
    } else if (nextMonth > 11) {
      nextMonth = 0;
      nextYear += 1;
    }
    setMonthIndex(nextMonth);
    setYear(nextYear);
  }

  const totalDays = getDaysInMonth(year, monthIndex);
  const offset = getFirstWeekday(year, monthIndex);

  const cells = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= totalDays; d++) cells.push(d);

  const minhaDisp = state.disponibilidade?.[currentUser.id] || {};
  const minhasExcecoes = (state.excecoesDisponibilidade || []).filter(
    (e) => e.usuarioId === currentUser.id
  );

  function eventosNoDia(iso) {
    return visiveis.eventos.filter((e) => !e.cancelada && e.inicio <= iso && iso <= e.fim);
  }

  function diaTemConflito(iso) {
    const doDia = eventosNoDia(iso);
    return doDia.some((e) => e.tipo === 'teste') && doDia.some((e) => e.tipo === 'academico');
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!form.titulo.trim() || !form.inicio) return;
    onCreateEvent({ ...form, fim: form.fim || form.inicio });
    setForm({
      titulo: '',
      tipo: 'reuniao',
      inicio: isoOf(year, monthIndex, 28),
      fim: isoOf(year, monthIndex, 28),
      visibilidade: 'setor',
      descricao: ''
    });
    setModalNovo(false);
  }

  function toggleParticipante(id) {
    setReuniaoForm((prev) => {
      const exists = prev.participantes.includes(id);
      return {
        ...prev,
        participantes: exists
          ? prev.participantes.filter((x) => x !== id)
          : [...prev.participantes, id]
      };
    });
  }

  function handleReuniaoSubmit(e) {
    e.preventDefault();
    if (!reuniaoForm.titulo.trim()) return;
    const turnoLabel =
      TURNOS_SEMANA.find((t) => t.id === reuniaoForm.turno)?.label || reuniaoForm.turno;
    onScheduleMeeting({
      titulo: reuniaoForm.titulo,
      inicio: reuniaoForm.inicio,
      horario: `${reuniaoForm.diaSemana} · ${turnoLabel}`,
      duracao: reuniaoForm.duracao,
      localOuLink: reuniaoForm.localOuLink,
      visibilidade: reuniaoForm.visibilidade,
      participantes: reuniaoForm.participantes,
      descricao: reuniaoForm.descricao
    });
    setReuniaoForm({
      titulo: '',
      inicio: '2027-01-26',
      diaSemana: 'Ter',
      turno: 'tarde',
      duracao: '60 min',
      localOuLink: 'Sala Leviatã — EST/UEA',
      visibilidade: 'setor',
      participantes: membrosSetor.map((m) => m.id),
      descricao: ''
    });
    setModalReuniao(false);
  }

  // Comparação de disponibilidade para a reunião (considera exceção da data escolhida)
  const slotReuniaoKey = `${reuniaoForm.diaSemana}|${reuniaoForm.turno}`;
  const ocupados = [];
  const naoInformados = [];
  for (const pid of reuniaoForm.participantes) {
    const pessoa = membros.find((m) => m.id === pid);
    if (!pessoa) continue;
    const exc = (state.excecoesDisponibilidade || []).find(
      (e) => e.usuarioId === pid && e.data === reuniaoForm.inicio
    );
    const st = exc?.status || state.disponibilidade?.[pid]?.[slotReuniaoKey] || 'nao_informado';
    if (st === 'ocupado') ocupados.push(pessoa.nome);
    if (st === 'nao_informado') naoInformados.push(pessoa.nome);
  }

  const membrosSetorDisp = membrosSetor.filter((m) =>
    subsetorDispFiltro === 'Todos' ? true : m.subsetor === subsetorDispFiltro
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#024ED7]">
            {MESES[monthIndex]} {year} · {currentUser.setor}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Calendário
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Reuniões, testes, disponibilidade semanal e datas acadêmicas da UEA.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setVisao('mes')}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer',
                visao === 'mes' ? 'bg-[#024ED7]/10 text-[#024ED7]' : 'text-slate-600 hover:text-slate-900'
              )}
            >
              Mês
            </button>
            <button
              type="button"
              onClick={() => setVisao('disponibilidade')}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer',
                visao === 'disponibilidade' ? 'bg-[#024ED7]/10 text-[#024ED7]' : 'text-slate-600 hover:text-slate-900'
              )}
            >
              Disponibilidade
            </button>
          </div>
          {isDiretoria(currentUser) && (
            <Button variant="accent" onClick={() => setModalReuniao(true)}>
              <Clock className="h-4 w-4" />
              Marcar reunião
            </Button>
          )}
          <Button variant="primary" onClick={() => setModalNovo(true)}>
            <Plus className="h-4 w-4" />
            Evento
          </Button>
        </div>
      </div>

      {conflitos.length > 0 && (
        <div className="rounded-xl border border-orange-200 bg-orange-50 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-[#FF6705] shrink-0" />
          <div className="text-sm">
            <p className="font-semibold text-slate-900">
              {conflitos.length} conflito{conflitos.length > 1 ? 's' : ''} detectado{conflitos.length > 1 ? 's' : ''} com o calendário da UEA
            </p>
            <p className="mt-0.5 text-xs text-slate-700">
              {conflitos.map((c) => `${c.teste.titulo} (${formatDateShort(c.teste.inicio)}) coincide com ${c.academico.titulo}`).join(' · ')}
            </p>
          </div>
        </div>
      )}

      {visao === 'disponibilidade' ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
            <Card className="lg:col-span-2 space-y-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Minha disponibilidade semanal</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Clique em qualquer horário para alternar entre Livre, Ocupado e Não informado.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-center text-xs border-collapse">
                  <thead>
                    <tr>
                      <th className="p-2 text-left text-slate-400 font-medium">Turno</th>
                      {DIAS_SEMANA.map((dia) => (
                        <th key={dia} className="p-2 text-slate-600 font-semibold">{dia}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {TURNOS_SEMANA.map((turno) => (
                      <tr key={turno.id} className="border-t border-slate-100">
                        <td className="p-2 text-left text-slate-700 font-medium whitespace-nowrap">
                          {turno.label}
                        </td>
                        {DIAS_SEMANA.map((dia) => {
                          const key = `${dia}|${turno.id}`;
                          const st = minhaDisp[key] || 'nao_informado';
                          const meta = DISP_META[st];
                          return (
                            <td key={key} className="p-1.5">
                              <button
                                type="button"
                                onClick={() => onUpdateAvailability(key, NEXT_DISP[st])}
                                className={cn(
                                  'w-full rounded-md border px-2 py-1.5 text-[11px] font-medium cursor-pointer transition-opacity hover:opacity-80',
                                  meta.cls
                                )}
                              >
                                {meta.label}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card className="space-y-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Exceções por data</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Informe dias específicos em que sua disponibilidade muda.
                </p>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onAddException?.(excForm);
                }}
                className="space-y-2.5"
              >
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    required
                    className={cn(INPUT_CLASS, 'py-1.5 text-xs')}
                    value={excForm.data}
                    onChange={(e) => setExcForm({ ...excForm, data: e.target.value })}
                  />
                  <select
                    className={cn(INPUT_CLASS, 'py-1.5 text-xs')}
                    value={excForm.status}
                    onChange={(e) => setExcForm({ ...excForm, status: e.target.value })}
                  >
                    <option value="ocupado">Ocupado</option>
                    <option value="livre">Livre</option>
                  </select>
                </div>
                <Button type="submit" variant="secondary" size="sm" className="w-full" disabled={isBusy}>
                  Salvar exceção
                </Button>
              </form>

              <div className="space-y-1.5 pt-1">
                {minhasExcecoes.length === 0 ? (
                  <p className="text-xs text-slate-400">Nenhuma exceção cadastrada.</p>
                ) : (
                  minhasExcecoes.map((exc) => (
                    <div
                      key={exc.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-1.5 text-xs"
                    >
                      <span className="font-mono-tech text-slate-700">{formatDateFull(exc.data)}</span>
                      <div className="flex items-center gap-1.5">
                        <span className={cn('rounded border px-2 py-0.5 text-[10px] font-medium', DISP_META[exc.status]?.cls)}>
                          {DISP_META[exc.status]?.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemoveException?.(exc.id)}
                          aria-label="Remover exceção"
                          className="text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>

          {isDiretoria(currentUser) && (
            <Card className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Disponibilidade do setor ({currentUser.setor})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Exibe apenas livre, ocupado ou não informado (privacidade do motivo preservada).
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <select
                    className={cn(INPUT_CLASS, 'w-auto py-1.5 text-xs')}
                    value={subsetorDispFiltro}
                    onChange={(e) => setSubsetorDispFiltro(e.target.value)}
                  >
                    <option value="Todos">Todos os subsetores</option>
                    {subsetores.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <select
                    className={cn(INPUT_CLASS, 'w-auto py-1.5 text-xs')}
                    value={turnoDispFiltro}
                    onChange={(e) => setTurnoDispFiltro(e.target.value)}
                  >
                    {TURNOS_SEMANA.map((t) => (
                      <option key={t.id} value={t.id}>{t.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="space-y-3">
                {membrosSetorDisp.map((m) => {
                  const d = state.disponibilidade?.[m.id] || {};
                  return (
                    <div key={m.id} className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
                      <p className="text-xs font-semibold text-slate-900 mb-2">
                        {m.nome} <span className="font-normal text-slate-500">· {m.subsetor}</span>
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {DIAS_SEMANA.map((dia) => {
                          const st = d[`${dia}|${turnoDispFiltro}`] || 'nao_informado';
                          return (
                            <span
                              key={dia}
                              className={cn(
                                'rounded-md border px-2 py-1 text-[10px] font-medium',
                                DISP_META[st].cls
                              )}
                            >
                              {dia}: {DISP_META[st].label}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-5 items-start">
          <Card className="xl:col-span-3 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                {MESES[monthIndex]} {year}
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => navMonth(-1)}
                  aria-label="Mês anterior"
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setYear(2027);
                    setMonthIndex(0);
                  }}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Jan 2027
                </button>
                <button
                  type="button"
                  onClick={() => navMonth(1)}
                  aria-label="Próximo mês"
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-semibold text-slate-400">
              {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((dia) => (
                <span key={dia}>{dia}</span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
              {cells.map((day, idx) => {
                if (!day) return <div key={`empty-${idx}`} className="h-20 sm:h-24" />;
                const iso = isoOf(year, monthIndex, day);
                const doDia = eventosNoDia(iso);
                const conflito = diaTemConflito(iso);
                return (
                  <div
                    key={iso}
                    className={cn(
                      'min-h-20 sm:min-h-24 rounded-lg border p-2 transition-colors',
                      conflito
                        ? 'border-orange-300 bg-orange-50'
                        : doDia.length > 0
                          ? 'border-slate-200 bg-slate-50/80'
                          : 'border-slate-100 bg-white'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-tech text-[11px] font-medium text-slate-500">
                        {day}
                      </span>
                      {conflito && <AlertTriangle className="h-3.5 w-3.5 text-[#FF6705]" />}
                    </div>
                    <div className="mt-1.5 space-y-1">
                      {doDia.slice(0, 2).map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => setEventoSelecionadoId(ev.id)}
                          title={ev.titulo}
                          className={cn(
                            'w-full text-left truncate rounded px-1.5 py-0.5 text-[10px] font-medium cursor-pointer hover:opacity-80',
                            ev.tipo === 'academico' && 'bg-orange-100 text-[#C2410C]',
                            ev.tipo === 'teste' && 'bg-sky-100 text-sky-800',
                            ev.tipo === 'reuniao' && 'bg-blue-100 text-[#024ED7]',
                            ev.tipo === 'entrega' && 'bg-emerald-100 text-emerald-800'
                          )}
                        >
                          {ev.titulo}
                        </button>
                      ))}
                      {doDia.length > 2 && (
                        <span className="text-[10px] text-slate-400">+{doDia.length - 2}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-2 mb-4">
              <CalendarDays className="h-4 w-4 text-[#024ED7]" />
              <h2 className="text-sm font-semibold text-slate-900">Eventos visíveis</h2>
            </div>
            <div className="space-y-3">
              {visiveis.eventos.map((ev) => {
                const meta = TIPO_META[ev.tipo] || TIPO_META.reuniao;
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => setEventoSelecionadoId(ev.id)}
                    className={cn(
                      'w-full text-left rounded-lg border border-slate-200/80 bg-slate-50/70 p-3 space-y-1.5 hover:border-[#024ED7]/40 transition-colors cursor-pointer',
                      ev.cancelada && 'opacity-55 line-through'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone={ev.cancelada ? 'neutral' : meta.tone}>
                        {ev.cancelada ? 'Cancelada' : meta.label}
                      </Badge>
                      <span className="font-mono-tech text-[10px] text-slate-500">
                        {formatDateShort(ev.inicio)}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-900">{ev.titulo}</p>
                    {ev.horario && (
                      <p className="font-mono-tech text-[10px] text-slate-500">
                        {ev.horario} {ev.duracao ? `· ${ev.duracao}` : ''}
                      </p>
                    )}
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      {ev.visibilidade === 'subsetor' ? (
                        <>
                          <Lock className="h-3 w-3 text-violet-600" />
                          <span>Exclusivo: {ev.subsetor}</span>
                        </>
                      ) : ev.visibilidade === 'equipe' ? (
                        <span>Toda a equipe</span>
                      ) : (
                        <>
                          <Users className="h-3 w-3" />
                          <span>Setor</span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {/* Modal: Detalhe da reunião / evento (RSVP, remarcar, cancelar, vincular ata) */}
      <Modal
        open={Boolean(eventoAtual)}
        onClose={() => {
          setEventoSelecionadoId(null);
          onClearInitialEvent?.();
        }}
        title={eventoAtual?.titulo || ''}
        subtitle={
          eventoAtual
            ? `${formatDateFull(eventoAtual.inicio)}${eventoAtual.horario ? ` · ${eventoAtual.horario}` : ''}${eventoAtual.duracao ? ` · ${eventoAtual.duracao}` : ''}`
            : ''
        }
      >
        {eventoAtual && (
          <div className="space-y-4">
            {eventoAtual.cancelada && <Badge tone="orange">Reunião cancelada</Badge>}
            {eventoAtual.localOuLink && (
              <p className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                <MapPin className="h-3.5 w-3.5 text-[#024ED7]" />
                {eventoAtual.localOuLink}
              </p>
            )}
            <p className="text-sm text-slate-600 leading-relaxed">
              {eventoAtual.descricao || 'Sem observações adicionais.'}
            </p>

            {/* RSVP para convidados */}
            {eventoAtual.tipo === 'reuniao' && !eventoAtual.cancelada && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2.5">
                <p className="text-xs font-semibold text-slate-800">Sua presença</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'confirmado', label: 'Confirmar' },
                    { id: 'pendente', label: 'A confirmar' },
                    { id: 'recusado', label: 'Recusar' }
                  ].map((opt) => {
                    const ativo = (eventoAtual.rsvp?.[currentUser.id] || 'pendente') === opt.id;
                    return (
                      <Button
                        key={opt.id}
                        size="sm"
                        disabled={isBusy}
                        variant={ativo ? 'primary' : 'secondary'}
                        onClick={() => onRespondRsvp?.(eventoAtual.id, opt.id)}
                      >
                        {opt.label}
                      </Button>
                    );
                  })}
                </div>

                {Array.isArray(eventoAtual.participantes) && eventoAtual.participantes.length > 0 && (
                  <div className="pt-2 border-t border-slate-200 space-y-1">
                    {eventoAtual.participantes.map((pid) => {
                      const p = membros.find((m) => m.id === pid);
                      const resp = eventoAtual.rsvp?.[pid] || 'pendente';
                      const rMeta = RSVP_META[resp] || RSVP_META.pendente;
                      return (
                        <div key={pid} className="flex items-center justify-between text-xs">
                          <span className="text-slate-700">{p?.nome || pid}</span>
                          <Badge tone={rMeta.tone}>{rMeta.label}</Badge>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Gerenciar reunião (Líder/Gerente do setor) */}
            {eventoAtual.tipo === 'reuniao' &&
              isDiretoria(currentUser) &&
              eventoAtual.setorId === currentUser.setorId &&
              !eventoAtual.cancelada && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onUpdateMeeting?.(eventoAtual.id, editMeeting);
                  }}
                  className="rounded-lg border border-blue-200/80 bg-blue-50/40 p-3.5 space-y-3"
                >
                  <p className="text-xs font-semibold text-slate-800">
                    Remarcar ou vincular ata
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className={LABEL_CLASS}>Nova data</label>
                      <input
                        type="date"
                        className={INPUT_CLASS}
                        value={editMeeting.inicio}
                        onChange={(e) => setEditMeeting({ ...editMeeting, inicio: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Duração</label>
                      <input
                        className={INPUT_CLASS}
                        value={editMeeting.duracao}
                        onChange={(e) => setEditMeeting({ ...editMeeting, duracao: e.target.value })}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Local ou link</label>
                    <input
                      className={INPUT_CLASS}
                      value={editMeeting.localOuLink}
                      onChange={(e) => setEditMeeting({ ...editMeeting, localOuLink: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Ata vinculada (opcional)</label>
                    <select
                      className={INPUT_CLASS}
                      value={editMeeting.ataId}
                      onChange={(e) => setEditMeeting({ ...editMeeting, ataId: e.target.value })}
                    >
                      <option value="">Sem ata vinculada</option>
                      {visiveis.atas.map((ata) => (
                        <option key={ata.id} value={ata.id}>
                          {ata.codigo} — {ata.titulo}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isBusy}
                      className="text-red-600 hover:bg-red-50 hover:text-red-700"
                      onClick={() => onUpdateMeeting?.(eventoAtual.id, { cancelada: true })}
                    >
                      Cancelar reunião
                    </Button>
                    <Button type="submit" variant="primary" size="sm" disabled={isBusy}>
                      Salvar ajustes
                    </Button>
                  </div>
                </form>
              )}
          </div>
        )}
      </Modal>

      {/* Modal: Marcar reunião com checagem de disponibilidade */}
      <Modal
        open={modalReuniao}
        onClose={() => setModalReuniao(false)}
        title="Marcar reunião do setor"
        subtitle="Compara a disponibilidade semanal e exceções da data (sem expor motivos)."
      >
        <form onSubmit={handleReuniaoSubmit} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Pauta / título</label>
            <input
              required
              className={INPUT_CLASS}
              placeholder="Ex.: Alinhamento semanal do setor"
              value={reuniaoForm.titulo}
              onChange={(e) => setReuniaoForm({ ...reuniaoForm, titulo: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className={LABEL_CLASS}>Data</label>
              <input
                type="date"
                required
                className={INPUT_CLASS}
                value={reuniaoForm.inicio}
                onChange={(e) => setReuniaoForm({ ...reuniaoForm, inicio: e.target.value })}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Dia</label>
              <select
                className={INPUT_CLASS}
                value={reuniaoForm.diaSemana}
                onChange={(e) => setReuniaoForm({ ...reuniaoForm, diaSemana: e.target.value })}
              >
                {DIAS_SEMANA.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Turno</label>
              <select
                className={INPUT_CLASS}
                value={reuniaoForm.turno}
                onChange={(e) => setReuniaoForm({ ...reuniaoForm, turno: e.target.value })}
              >
                {TURNOS_SEMANA.map((t) => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className={LABEL_CLASS}>Duração</label>
              <select
                className={INPUT_CLASS}
                value={reuniaoForm.duracao}
                onChange={(e) => setReuniaoForm({ ...reuniaoForm, duracao: e.target.value })}
              >
                <option value="30 min">30 min</option>
                <option value="45 min">45 min</option>
                <option value="60 min">60 min</option>
                <option value="90 min">90 min</option>
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Local ou link</label>
              <input
                className={INPUT_CLASS}
                placeholder="Sala ou link Meet"
                value={reuniaoForm.localOuLink}
                onChange={(e) => setReuniaoForm({ ...reuniaoForm, localOuLink: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>Participantes ({currentUser.setor})</label>
            <div className="flex flex-wrap gap-2">
              {membrosSetor.map((m) => {
                const checked = reuniaoForm.participantes.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleParticipante(m.id)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-medium cursor-pointer transition-colors',
                      checked
                        ? 'border-[#024ED7] bg-[#024ED7]/10 text-[#024ED7]'
                        : 'border-slate-200 bg-white text-slate-600'
                    )}
                  >
                    {m.nome}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1.5 text-xs">
            {ocupados.length === 0 && naoInformados.length === 0 && reuniaoForm.participantes.length > 0 && (
              <p className="font-medium text-emerald-700">
                Todos os convidados selecionados estão livres neste horário.
              </p>
            )}
            {ocupados.length > 0 && (
              <p className="text-[#C2410C]">
                <strong>Conflito:</strong> {ocupados.join(', ')} (ocupado — motivo privado).
              </p>
            )}
            {naoInformados.length > 0 && (
              <p className="text-slate-600">
                <strong>Disponibilidade não informada:</strong> {naoInformados.join(', ')}.
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setModalReuniao(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={isBusy}>
              Enviar convite
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Adicionar evento simples */}
      <Modal
        open={modalNovo}
        onClose={() => setModalNovo(false)}
        title="Adicionar evento"
        subtitle="Defina se o compromisso é do seu subsetor, do setor inteiro ou de toda a equipe."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Título</label>
            <input
              required
              className={INPUT_CLASS}
              value={form.titulo}
              onChange={(e) => setForm({ ...form, titulo: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Tipo</label>
              <select
                className={INPUT_CLASS}
                value={form.tipo}
                onChange={(e) => setForm({ ...form, tipo: e.target.value })}
              >
                <option value="reuniao">Reunião</option>
                <option value="teste">Teste Poraquê</option>
                <option value="entrega">Entrega</option>
                <option value="academico">UEA / Acadêmico</option>
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Visibilidade</label>
              <select
                className={INPUT_CLASS}
                value={form.visibilidade}
                onChange={(e) => setForm({ ...form, visibilidade: e.target.value })}
              >
                <option value="setor">Compartilhado no setor</option>
                <option value="subsetor">Exclusivo do subsetor</option>
                <option value="equipe">Toda a equipe</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Início</label>
              <input
                type="date"
                required
                className={INPUT_CLASS}
                value={form.inicio}
                onChange={(e) => setForm({ ...form, inicio: e.target.value })}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Fim</label>
              <input
                type="date"
                className={INPUT_CLASS}
                value={form.fim}
                onChange={(e) => setForm({ ...form, fim: e.target.value })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setModalNovo(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={isBusy}>
              Salvar evento
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
