import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Cake,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Flag,
  Lock,
  MapPin,
  Plus,
  Trash2,
  Users
} from 'lucide-react';
import { DIAS_SEMANA, getSetorById, TURNOS_SEMANA } from '../data/estruturaEquipe';
import { isCapitao, isDiretoria } from '../lib/permissions';
import { gerarEventosAniversario } from '../services/sapService';
import { Badge, Button, Card, INPUT_CLASS, LABEL_CLASS, Modal } from './Ui';
import { addDaysIso, cn, formatDateFull, formatDateShort, getCurrentLocalIso } from '../lib/cn';

const TIPO_META = {
  academico: { label: 'UEA / Acadêmico', tone: 'orange' },
  teste: { label: 'Teste Poraquê', tone: 'sky' },
  reuniao: { label: 'Reunião', tone: 'royal' },
  entrega: { label: 'Entrega', tone: 'emerald' },
  aniversario: { label: 'Aniversário', tone: 'pink' },
  prazo: { label: 'Prazo de atividade', tone: 'violet' }
};

const ACADEMICO_CAT_META = {
  feriado: { label: 'Feriado UEA', tone: 'rose', pill: 'bg-rose-100 text-rose-800' },
  provas_finais: { label: 'Provas finais', tone: 'orange', pill: 'bg-orange-100 text-[#C2410C]' },
  matricula: { label: 'Matrícula / Ajuste', tone: 'sky', pill: 'bg-amber-100 text-amber-900' },
  trancamento: { label: 'Trancamento', tone: 'orange', pill: 'bg-amber-100 text-amber-900' },
  periodo_letivo: { label: 'Período letivo', tone: 'emerald', pill: 'bg-teal-100 text-teal-800' },
  recesso: { label: 'Recesso escolar', tone: 'neutral', pill: 'bg-slate-200/80 text-slate-700' }
};

const STATUS_ATIVIDADE_LABEL = {
  a_fazer: 'A fazer',
  em_andamento: 'Em andamento',
  aguardando_material: 'Aguardando material',
  concluida: 'Concluída'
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

const WEEKDAY_LABELS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function getWeekdayLabel(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return '';
  return WEEKDAY_LABELS[new Date(y, m - 1, d).getDay()];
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
  refDate = null,
  isBusy = false,
  initialEventId = null,
  onClearInitialEvent,
  onNavigate,
  onCreateEvent,
  onEditEvent,
  onDeleteEvent,
  onUpdateAvailability,
  onAddException,
  onRemoveException,
  onScheduleMeeting,
  onRespondRsvp,
  onUpdateMeeting
}) {
  const today = refDate || getCurrentLocalIso();
  const [initY, initM] = today.split('-').map(Number);
  const podeGerirDisponibilidade = Boolean(onUpdateAvailability);
  const [visao, setVisao] = useState('mes');
  const [year, setYear] = useState(initY || 2027);
  const [monthIndex, setMonthIndex] = useState((initM || 1) - 1);
  const [modalNovo, setModalNovo] = useState(false);
  const [modalReuniao, setModalReuniao] = useState(false);
  const [incluirOutrosSetores, setIncluirOutrosSetores] = useState(isCapitao(currentUser));
  const [diaModalIso, setDiaModalIso] = useState(null);
  const [diaSelecionadoIso, setDiaSelecionadoIso] = useState(today);
  const [mostrarPrazos, setMostrarPrazos] = useState(true);
  const [mostrarAcademico, setMostrarAcademico] = useState(true);
  const [confirmDeleteEv, setConfirmDeleteEv] = useState(false);
  const [eventoSelecionadoId, setEventoSelecionadoId] = useState(initialEventId);
  const [subsetorDispFiltro, setSubsetorDispFiltro] = useState('Todos');
  const [turnoDispFiltro, setTurnoDispFiltro] = useState('tarde');
  const [excForm, setExcForm] = useState({ data: addDaysIso(today, 2), status: 'ocupado' });

  const setorInfo = getSetorById(currentUser.setorId);
  const subsetores = setorInfo ? setorInfo.subsetores : [];

  const membrosSetor = useMemo(
    () =>
      membros.filter(
        (m) => m.ativo !== false && m.setorId === currentUser.setorId
      ),
    [membros, currentUser.setorId]
  );

  const membrosAtivosTodos = useMemo(
    () => membros.filter((m) => m.ativo !== false),
    [membros]
  );

  const [form, setForm] = useState({
    titulo: '',
    tipo: 'reuniao',
    inicio: today,
    fim: today,
    visibilidade: 'setor',
    descricao: ''
  });

  const [reuniaoForm, setReuniaoForm] = useState({
    titulo: '',
    inicio: addDaysIso(today, 2),
    turno: 'tarde',
    duracao: '60 min',
    localOuLink: 'Sala Leviatã — EST/UEA',
    visibilidade: 'setor',
    participantes: membrosSetor.map((m) => m.id),
    descricao: ''
  });

  const [editEventForm, setEditEventForm] = useState({
    titulo: '',
    tipo: 'reuniao',
    inicio: '',
    fim: '',
    visibilidade: 'setor',
    descricao: ''
  });

  const [editMeeting, setEditMeeting] = useState({
    titulo: '',
    descricao: '',
    inicio: '',
    turno: 'tarde',
    horario: '',
    duracao: '',
    localOuLink: '',
    ataId: ''
  });

  useEffect(() => {
    const [hy, hm] = today.split('-').map(Number);
    if (hy && hm) {
      setYear(hy);
      setMonthIndex(hm - 1);
    }
    setExcForm((prev) => ({ ...prev, data: addDaysIso(today, 2) }));
    setForm((prev) => ({ ...prev, inicio: today, fim: today }));
    setDiaSelecionadoIso(today);
    setReuniaoForm((prev) => ({ ...prev, inicio: addDaysIso(today, 2) }));
  }, [today]);

  useEffect(() => {
    setReuniaoForm((prev) => ({
      ...prev,
      participantes: isCapitao(currentUser) ? [] : membrosSetor.map((m) => m.id)
    }));
    setIncluirOutrosSetores(isCapitao(currentUser));
  }, [currentUser.id, membrosSetor.length]);

  useEffect(() => {
    if (initialEventId) setEventoSelecionadoId(initialEventId);
  }, [initialEventId]);

  const eventosCalendario = useMemo(() => {
    const base = (visiveis.eventos || []).filter((e) => {
      if (e.tipo === 'aniversario' || e.tipo === 'prazo') return false;
      if (!mostrarAcademico && e.origem === 'uea_oficial') return false;
      return true;
    });
    const aniversarios = gerarEventosAniversario(membros, year);
    const prazos = mostrarPrazos
      ? (visiveis.atividades || [])
          .filter((at) => Boolean(at.prazo))
          .map((at) => ({
            id: `prazo-${at.id}`,
            tipo: 'prazo',
            titulo: `${at.codigo} · ${at.titulo}`,
            inicio: at.prazo,
            fim: at.prazo,
            setorId: at.setorId,
            subsetor: at.subsetor || '',
            visibilidade: at.visibilidade || 'setor',
            descricao: at.descricao || '',
            atividadeId: at.id,
            atividadeCodigo: at.codigo,
            atividadeStatus: at.status,
            atividadeResponsavel: at.responsavel || 'A definir',
            caminhoCritico: Boolean(at.caminhoCritico),
            concluida: at.status === 'concluida',
            atrasada: Boolean(at.prazo < today && at.status !== 'concluida')
          }))
      : [];
    return [...base, ...aniversarios, ...prazos].sort((a, b) => {
      const recA = a.categoria === 'recesso' ? 1 : 0;
      const recB = b.categoria === 'recesso' ? 1 : 0;
      return a.inicio.localeCompare(b.inicio) || recA - recB;
    });
  }, [visiveis.eventos, visiveis.atividades, membros, year, mostrarPrazos, mostrarAcademico, today]);

  const eventoAtual = eventoSelecionadoId
    ? eventosCalendario.find((e) => e.id === eventoSelecionadoId) || null
    : null;

  useEffect(() => {
    if (eventoAtual) {
      setEditMeeting({
        titulo: eventoAtual.titulo || '',
        descricao: eventoAtual.descricao || '',
        inicio: eventoAtual.inicio || '',
        turno: eventoAtual.turno || 'tarde',
        horario: eventoAtual.horario || '',
        duracao: eventoAtual.duracao || '60 min',
        localOuLink: eventoAtual.localOuLink || '',
        ataId: eventoAtual.ataId || ''
      });
      setEditEventForm({
        titulo: eventoAtual.titulo || '',
        tipo: eventoAtual.tipo || 'reuniao',
        inicio: eventoAtual.inicio || '',
        fim: eventoAtual.fim || eventoAtual.inicio || '',
        visibilidade: eventoAtual.visibilidade || 'setor',
        descricao: eventoAtual.descricao || ''
      });
      setConfirmDeleteEv(false);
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
    setDiaSelecionadoIso(today.startsWith(isoOf(nextYear, nextMonth, 1).slice(0, 7))
      ? today
      : isoOf(nextYear, nextMonth, 1));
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

  const monthStartIso = isoOf(year, monthIndex, 1);
  const monthEndIso = isoOf(year, monthIndex, totalDays);

  function eventosNoDia(iso) {
    return eventosCalendario
      .filter((e) => !e.cancelada && e.inicio <= iso && iso <= (e.fim || e.inicio))
      .sort((a, b) => {
        const recA = a.categoria === 'recesso' ? 1 : 0;
        const recB = b.categoria === 'recesso' ? 1 : 0;
        if (recA !== recB) return recA - recB;
        const ferA = a.categoria === 'feriado' ? 0 : 1;
        const ferB = b.categoria === 'feriado' ? 0 : 1;
        if (ferA !== ferB) return ferA - ferB;
        return a.inicio.localeCompare(b.inicio);
      });
  }

  const eventosDoMes = useMemo(
    () =>
      eventosCalendario.filter((e) => {
        const fim = e.fim || e.inicio;
        return e.inicio <= monthEndIso && fim >= monthStartIso;
      }),
    [eventosCalendario, monthStartIso, monthEndIso]
  );

  function diaTemConflito(iso) {
    const doDia = eventosNoDia(iso);
    return doDia.some((e) => e.tipo === 'teste') && doDia.some((e) => e.tipo === 'academico');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.titulo.trim() || !form.inicio) return;
    const ok = await onCreateEvent({ ...form, fim: form.fim || form.inicio });
    if (!ok) return;
    setForm({
      titulo: '',
      tipo: 'reuniao',
      inicio: isoOf(year, monthIndex, Math.min(28, totalDays)),
      fim: isoOf(year, monthIndex, Math.min(28, totalDays)),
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

  async function handleReuniaoSubmit(e) {
    e.preventDefault();
    if (!reuniaoForm.titulo.trim()) return;
    const diaDerivado = getWeekdayLabel(reuniaoForm.inicio);
    const turnoLabel =
      TURNOS_SEMANA.find((t) => t.id === reuniaoForm.turno)?.label || reuniaoForm.turno;
    const ok = await onScheduleMeeting({
      titulo: reuniaoForm.titulo,
      inicio: reuniaoForm.inicio,
      turno: reuniaoForm.turno,
      horario: `${diaDerivado} · ${turnoLabel}`,
      duracao: reuniaoForm.duracao,
      localOuLink: reuniaoForm.localOuLink,
      visibilidade: reuniaoForm.visibilidade,
      participantes: reuniaoForm.participantes,
      descricao: reuniaoForm.descricao
    });
    if (!ok) return;
    setReuniaoForm({
      titulo: '',
      inicio: addDaysIso(today, 2),
      turno: 'tarde',
      duracao: '60 min',
      localOuLink: 'Sala Leviatã — EST/UEA',
      visibilidade: 'setor',
      participantes: isCapitao(currentUser) ? [] : membrosSetor.map((m) => m.id),
      descricao: ''
    });
    setIncluirOutrosSetores(isCapitao(currentUser));
    setModalReuniao(false);
  }

  // Comparação de disponibilidade: 1) reuniões já marcadas, 2) exceções da data, 3) grade semanal
  const diaDerivadoReuniao = getWeekdayLabel(reuniaoForm.inicio);
  const fimDeSemana = diaDerivadoReuniao === 'Sáb' || diaDerivadoReuniao === 'Dom';
  const slotReuniaoKey = `${diaDerivadoReuniao}|${reuniaoForm.turno}`;
  const conflitosReuniao = [];
  const ocupados = [];
  const naoInformados = [];
  for (const pid of reuniaoForm.participantes) {
    const pessoa = membros.find((m) => m.id === pid);
    if (!pessoa) continue;
    const reuniaoConflito = (state.eventos || []).find(
      (ev) =>
        !ev.cancelada &&
        ev.tipo === 'reuniao' &&
        ev.inicio === reuniaoForm.inicio &&
        (!ev.turno || ev.turno === reuniaoForm.turno) &&
        Array.isArray(ev.participantes) &&
        ev.participantes.includes(pid)
    );
    if (reuniaoConflito) {
      conflitosReuniao.push(`${pessoa.nome} (${reuniaoConflito.titulo})`);
      continue;
    }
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
            {onCreateEvent ? 'Reuniões, prazos, testes e datas acadêmicas.' : 'Prazos das atividades registradas no portal.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {podeGerirDisponibilidade && <div className="inline-flex w-full rounded-lg border border-slate-200 bg-white p-0.5 sm:w-auto">
            <button
              type="button"
              onClick={() => setVisao('mes')}
              className={cn(
                'min-h-11 flex-1 rounded-md px-3 text-xs font-medium cursor-pointer sm:min-h-0 sm:py-1.5',
                visao === 'mes' ? 'bg-[#024ED7]/10 text-[#024ED7]' : 'text-slate-600 hover:text-slate-900'
              )}
            >
              Mês
            </button>
            <button
              type="button"
              onClick={() => setVisao('disponibilidade')}
              className={cn(
                'min-h-11 flex-1 rounded-md px-3 text-xs font-medium cursor-pointer sm:min-h-0 sm:py-1.5',
                visao === 'disponibilidade' ? 'bg-[#024ED7]/10 text-[#024ED7]' : 'text-slate-600 hover:text-slate-900'
              )}
            >
              Disponibilidade
            </button>
          </div>}
          {onScheduleMeeting && (isDiretoria(currentUser) || isCapitao(currentUser)) && (
            <Button variant="accent" onClick={() => setModalReuniao(true)}>
              <Clock className="h-4 w-4" />
              Marcar reunião
            </Button>
          )}
          {onCreateEvent && <Button
            variant="primary"
            onClick={() => {
              setForm((prev) => ({
                ...prev,
                inicio: diaSelecionadoIso || today,
                fim: diaSelecionadoIso || today
              }));
              setModalNovo(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Evento
          </Button>}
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
                        {m.nome} {m.subsetor && <span className="font-normal text-slate-500">· {m.subsetor}</span>}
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
          <Card className="min-w-0 xl:col-span-3 space-y-4 max-sm:p-3">
            <div className="flex items-center justify-between gap-2">
              <h2 aria-live="polite" className="text-sm font-semibold text-slate-900 sm:text-base">
                {MESES[monthIndex]} {year}
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-pressed={mostrarAcademico}
                  onClick={() => setMostrarAcademico((v) => !v)}
                  className={cn(
                    'inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium cursor-pointer transition-colors sm:min-h-8',
                    mostrarAcademico
                      ? 'border-orange-200 bg-orange-50 text-[#C2410C]'
                      : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                  )}
                >
                  <CalendarDays className="h-3.5 w-3.5" />
                  UEA
                </button>
                <button
                  type="button"
                  aria-pressed={mostrarPrazos}
                  onClick={() => setMostrarPrazos((v) => !v)}
                  className={cn(
                    'inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium cursor-pointer transition-colors sm:min-h-8',
                    mostrarPrazos
                      ? 'border-violet-200 bg-violet-50 text-violet-700'
                      : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                  )}
                >
                  <Flag className="h-3.5 w-3.5" />
                  Prazos
                </button>
                <button
                  type="button"
                  onClick={() => navMonth(-1)}
                  aria-label="Mês anterior"
                  className="grid size-11 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer sm:size-8"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const [hy, hm] = today.split('-').map(Number);
                    setYear(hy || 2027);
                    setMonthIndex((hm || 1) - 1);
                    setDiaSelecionadoIso(today);
                  }}
                  className="min-h-11 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer sm:min-h-8"
                >
                  Hoje
                </button>
                <button
                  type="button"
                  onClick={() => navMonth(1)}
                  aria-label="Próximo mês"
                  className="grid size-11 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer sm:size-8"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-0.5 text-center text-[11px] font-semibold text-slate-500 sm:gap-2">
              {WEEKDAY_LABELS.map((dia) => (
                <span key={dia}>{dia}</span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-0.5 sm:hidden">
              {cells.map((day, idx) => {
                if (!day) return <div key={`empty-${idx}`} />;
                const iso = isoOf(year, monthIndex, day);
                const eventos = eventosNoDia(iso);
                const conflito = diaTemConflito(iso);
                const selecionado = diaSelecionadoIso === iso;
                return (
                  <button
                    key={iso}
                    type="button"
                    aria-current={iso === today ? 'date' : undefined}
                    aria-pressed={selecionado}
                    aria-label={`${formatDateFull(iso)}, ${eventos.length} evento(s)${conflito ? ', conflito com o calendário acadêmico' : ''}`}
                    onClick={() => setDiaSelecionadoIso(iso)}
                    className={cn(
                      'flex min-h-11 flex-col items-center justify-center gap-1 rounded-lg border text-sm font-semibold transition-colors motion-reduce:transition-none cursor-pointer',
                      selecionado ? 'border-[#024ED7] bg-[#024ED7] text-white'
                        : iso === today ? 'border-[#024ED7]/35 bg-blue-50 text-[#024ED7]'
                        : conflito ? 'border-orange-200 bg-orange-50 text-orange-800'
                        : 'border-transparent text-slate-700 hover:bg-slate-50'
                    )}
                  >
                    {day}
                    <span aria-hidden="true" className="flex h-2 items-center">
                      {conflito ? <AlertTriangle className="size-3" /> : eventos.length > 0 && (
                        <span className={cn('size-1.5 rounded-full', selecionado ? 'bg-white' : 'bg-[#024ED7]')} />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="hidden grid-cols-7 gap-2 sm:grid">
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
                            ev.tipo === 'academico' && (ACADEMICO_CAT_META[ev.categoria]?.pill || 'bg-orange-100 text-[#C2410C]'),
                            ev.tipo === 'teste' && 'bg-sky-100 text-sky-800',
                            ev.tipo === 'reuniao' && 'bg-blue-100 text-[#024ED7]',
                            ev.tipo === 'entrega' && 'bg-emerald-100 text-emerald-800',
                            ev.tipo === 'aniversario' && 'bg-pink-100 text-pink-800',
                            ev.tipo === 'prazo' && ev.atrasada && 'bg-rose-100 text-rose-800',
                            ev.tipo === 'prazo' && !ev.atrasada && ev.concluida && 'bg-emerald-50 text-emerald-700 line-through opacity-75',
                            ev.tipo === 'prazo' && !ev.atrasada && !ev.concluida && 'bg-violet-100 text-violet-800'
                          )}
                        >
                          {ev.tipo === 'aniversario' && (
                            <Cake className="h-2.5 w-2.5 inline mr-1 shrink-0 -mt-0.5" />
                          )}
                          {ev.tipo === 'prazo' && (
                            <Flag className="h-2.5 w-2.5 inline mr-1 shrink-0 -mt-0.5" />
                          )}
                          {ev.titulo}
                        </button>
                      ))}
                      {doDia.length > 2 && (
                        <button
                          type="button"
                          onClick={() => setDiaModalIso(iso)}
                          className="text-[10px] font-medium text-[#024ED7] hover:underline cursor-pointer"
                        >
                          +{doDia.length - 2} ver todos
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="min-w-0 max-sm:p-3">
            <div className="flex items-center gap-2 mb-4">
              <CalendarDays className="h-4 w-4 text-[#024ED7]" />
              <h2 className="hidden text-sm font-semibold text-slate-900 sm:block">Eventos do mês</h2>
              <h2 aria-live="polite" className="text-sm font-semibold text-slate-900 sm:hidden">
                {getWeekdayLabel(diaSelecionadoIso)} · {formatDateFull(diaSelecionadoIso)}
              </h2>
            </div>
            <div
              key={diaSelecionadoIso}
              role="region"
              aria-label="Lista de eventos"
              tabIndex={0}
              className="max-h-[min(45dvh,22rem)] space-y-3 overflow-y-auto px-0.5 pr-2 pb-0.5 [scrollbar-gutter:stable] sm:max-h-[min(60dvh,38rem)]"
            >
              {!eventosDoMes.some((e) => e.inicio <= diaSelecionadoIso && diaSelecionadoIso <= (e.fim || e.inicio)) && (
                <p className="text-sm text-slate-500 sm:hidden">Nenhum evento neste dia.</p>
              )}
              {eventosDoMes.length === 0 && (
                <p className="hidden text-sm text-slate-500 sm:block">Nenhum evento neste mês.</p>
              )}
              {eventosDoMes.map((ev) => {
                const meta = TIPO_META[ev.tipo] || TIPO_META.reuniao;
                const catMeta = ev.tipo === 'academico' ? ACADEMICO_CAT_META[ev.categoria] : null;
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => setEventoSelecionadoId(ev.id)}
                    className={cn(
                      'w-full text-left rounded-lg border border-slate-200/80 bg-slate-50/70 p-3 space-y-1.5 hover:border-[#024ED7]/40 transition-colors cursor-pointer',
                      (ev.inicio > diaSelecionadoIso || diaSelecionadoIso > (ev.fim || ev.inicio)) && 'hidden sm:block',
                      ev.cancelada && 'opacity-55 line-through'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge
                        tone={
                          ev.cancelada
                            ? 'neutral'
                            : ev.tipo === 'prazo'
                              ? ev.atrasada
                                ? 'rose'
                                : ev.concluida
                                  ? 'emerald'
                                  : 'violet'
                              : catMeta
                                ? catMeta.tone
                                : meta.tone
                        }
                      >
                        {!ev.cancelada && ev.tipo === 'aniversario' && (
                          <Cake className="h-3 w-3" />
                        )}
                        {!ev.cancelada && ev.tipo === 'prazo' && (
                          <Flag className="h-3 w-3" />
                        )}
                        {ev.cancelada
                          ? 'Cancelada'
                          : ev.tipo === 'prazo'
                            ? ev.atrasada
                              ? 'Prazo atrasado'
                              : ev.concluida
                                ? 'Atividade concluída'
                                : meta.label
                            : catMeta
                              ? catMeta.label
                              : meta.label}
                      </Badge>
                      <span className="font-mono-tech text-[10px] text-slate-500 whitespace-nowrap">
                        {ev.fim && ev.fim !== ev.inicio
                          ? `${formatDateShort(ev.inicio)} → ${formatDateShort(ev.fim)}`
                          : formatDateShort(ev.inicio)}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-900">{ev.titulo}</p>
                    {ev.tipo === 'prazo' && ev.atividadeResponsavel && (
                      <p className="text-[11px] text-slate-500 truncate">
                        Resp.: {ev.atividadeResponsavel}
                      </p>
                    )}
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
            ? `${formatDateFull(eventoAtual.inicio)}${eventoAtual.fim && eventoAtual.fim !== eventoAtual.inicio ? ` a ${formatDateFull(eventoAtual.fim)}` : ''}${eventoAtual.horario ? ` · ${eventoAtual.horario}` : ''}${eventoAtual.duracao ? ` · ${eventoAtual.duracao}` : ''}`
            : ''
        }
      >
        {eventoAtual && (
          <div className="space-y-4">
            {eventoAtual.cancelada && <Badge tone="orange">Reunião cancelada</Badge>}
            {eventoAtual.origem === 'uea_oficial' && (
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={ACADEMICO_CAT_META[eventoAtual.categoria]?.tone || 'orange'}>
                  <CalendarDays className="h-3 w-3" />
                  {ACADEMICO_CAT_META[eventoAtual.categoria]?.label || 'UEA / Acadêmico'}
                </Badge>
                <span className="text-[11px] text-slate-500">
                  Calendário Acadêmico Oficial UEA — Cursos de Graduação de Oferta Regular.
                </span>
              </div>
            )}
            {eventoAtual.tipo === 'aniversario' && (
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="pink">
                  <Cake className="h-3 w-3" />
                  Aniversário
                </Badge>
                <span className="text-[11px] text-slate-500">
                  Gerado automaticamente a partir do cadastro de membros.
                </span>
              </div>
            )}
            {eventoAtual.tipo === 'prazo' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={eventoAtual.atrasada ? 'rose' : eventoAtual.concluida ? 'emerald' : 'violet'}>
                    <Flag className="h-3 w-3" />
                    {eventoAtual.atrasada
                      ? 'Prazo atrasado'
                      : eventoAtual.concluida
                        ? 'Concluída'
                        : 'Prazo de atividade'}
                  </Badge>
                  {STATUS_ATIVIDADE_LABEL[eventoAtual.atividadeStatus] && (
                    <Badge tone="neutral">
                      {STATUS_ATIVIDADE_LABEL[eventoAtual.atividadeStatus]}
                    </Badge>
                  )}
                  {eventoAtual.caminhoCritico && (
                    <Badge tone="rose">Caminho crítico</Badge>
                  )}
                </div>
                <p className="text-xs text-slate-600">
                  <strong>Responsável:</strong> {eventoAtual.atividadeResponsavel}
                  {eventoAtual.subsetor ? ` · Subsetor: ${eventoAtual.subsetor}` : ' · Geral do setor'}
                </p>
                {onNavigate && eventoAtual.atividadeId && (
                  <div>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        const atId = eventoAtual.atividadeId;
                        setEventoSelecionadoId(null);
                        onClearInitialEvent?.();
                        onNavigate('atividades', atId);
                      }}
                    >
                      Abrir atividade
                    </Button>
                  </div>
                )}
              </div>
            )}
            {eventoAtual.localOuLink && (
              <p className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                <MapPin className="h-3.5 w-3.5 text-[#024ED7]" />
                {eventoAtual.localOuLink}
              </p>
            )}
            <p className="text-sm text-slate-600 leading-relaxed">
              {eventoAtual.descricao || 'Sem observações adicionais.'}
            </p>
            {eventoAtual.ataId && onNavigate && (
              <div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const aid = eventoAtual.ataId;
                    setEventoSelecionadoId(null);
                    onNavigate('atas', aid);
                  }}
                >
                  <FileText className="h-3.5 w-3.5" />
                  Abrir ata vinculada
                </Button>
              </div>
            )}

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

            {/* Gerenciar reunião (Líder/Gerente do setor ou Capitão) */}
            {eventoAtual.tipo === 'reuniao' &&
              (isDiretoria(currentUser) || isCapitao(currentUser)) &&
              (isCapitao(currentUser) || eventoAtual.setorId === currentUser.setorId) &&
              !eventoAtual.cancelada && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const dia = getWeekdayLabel(editMeeting.inicio);
                    const turnoLabel =
                      TURNOS_SEMANA.find((t) => t.id === editMeeting.turno)?.label || editMeeting.turno;
                    await onUpdateMeeting?.(eventoAtual.id, {
                      ...editMeeting,
                      horario: `${dia} · ${turnoLabel}`
                    });
                  }}
                  className="rounded-lg border border-blue-200/80 bg-blue-50/40 p-3.5 space-y-3"
                >
                  <p className="text-xs font-semibold text-slate-800">
                    Editar, remarcar ou vincular ata
                  </p>
                  <div>
                    <label className={LABEL_CLASS}>Título</label>
                    <input
                      required
                      className={INPUT_CLASS}
                      value={editMeeting.titulo}
                      onChange={(e) => setEditMeeting({ ...editMeeting, titulo: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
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
                      <label className={LABEL_CLASS}>Turno</label>
                      <select
                        className={INPUT_CLASS}
                        value={editMeeting.turno}
                        onChange={(e) => setEditMeeting({ ...editMeeting, turno: e.target.value })}
                      >
                        {TURNOS_SEMANA.map((t) => (
                          <option key={t.id} value={t.id}>{t.label}</option>
                        ))}
                      </select>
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
                    <label className={LABEL_CLASS}>Descrição</label>
                    <textarea
                      rows={2}
                      className={INPUT_CLASS}
                      value={editMeeting.descricao}
                      onChange={(e) => setEditMeeting({ ...editMeeting, descricao: e.target.value })}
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
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={isBusy}
                        className="text-orange-700 hover:bg-orange-50"
                        onClick={() => onUpdateMeeting?.(eventoAtual.id, { cancelada: true })}
                      >
                        Cancelar reunião
                      </Button>
                      {onDeleteEvent && (
                        confirmDeleteEv ? (
                          <>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={isBusy}
                              className="text-red-600 hover:bg-red-50"
                              onClick={async () => {
                                const ok = await onDeleteEvent(eventoAtual.id);
                                if (!ok) return;
                                setEventoSelecionadoId(null);
                                setConfirmDeleteEv(false);
                                onClearInitialEvent?.();
                              }}
                            >
                              Confirmar exclusão
                            </Button>
                            <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmDeleteEv(false)}>
                              Voltar
                            </Button>
                          </>
                        ) : (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:bg-red-50"
                            onClick={() => setConfirmDeleteEv(true)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Excluir
                          </Button>
                        )
                      )}
                    </div>
                    <Button type="submit" variant="primary" size="sm" disabled={isBusy}>
                      Salvar ajustes
                    </Button>
                  </div>
                </form>
              )}

            {/* Editar / Excluir evento comum (não reunião e não aniversário) */}
            {eventoAtual.tipo !== 'reuniao' &&
              eventoAtual.tipo !== 'aniversario' &&
              eventoAtual.tipo !== 'prazo' &&
              eventoAtual.origem !== 'uea_oficial' &&
              (isCapitao(currentUser) ||
                eventoAtual.setorId === currentUser.setorId ||
                (eventoAtual.visibilidade === 'equipe' && isDiretoria(currentUser))) &&
              (onEditEvent || onDeleteEvent) && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await onEditEvent?.(eventoAtual.id, editEventForm);
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5"
                >
                  <p className="text-xs font-semibold text-slate-800">Editar / excluir evento</p>
                  <input
                    required
                    className={cn(INPUT_CLASS, 'py-1.5 text-xs')}
                    value={editEventForm.titulo}
                    onChange={(e) => setEditEventForm({ ...editEventForm, titulo: e.target.value })}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="date"
                      required
                      className={cn(INPUT_CLASS, 'py-1.5 text-xs')}
                      value={editEventForm.inicio}
                      onChange={(e) => setEditEventForm({ ...editEventForm, inicio: e.target.value })}
                    />
                    <input
                      type="date"
                      className={cn(INPUT_CLASS, 'py-1.5 text-xs')}
                      value={editEventForm.fim}
                      onChange={(e) => setEditEventForm({ ...editEventForm, fim: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      className={cn(INPUT_CLASS, 'py-1.5 text-xs')}
                      value={editEventForm.tipo}
                      onChange={(e) => setEditEventForm({ ...editEventForm, tipo: e.target.value })}
                    >
                      <option value="reuniao">Reunião</option>
                      <option value="teste">Teste Poraquê</option>
                      <option value="entrega">Entrega</option>
                      <option value="academico">UEA / Acadêmico</option>
                    </select>
                    <select
                      className={cn(INPUT_CLASS, 'py-1.5 text-xs')}
                      value={editEventForm.visibilidade}
                      onChange={(e) => setEditEventForm({ ...editEventForm, visibilidade: e.target.value })}
                    >
                      <option value="setor">Compartilhado no setor</option>
                      <option value="subsetor">Exclusivo do subsetor</option>
                      <option value="equipe">Toda a equipe</option>
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Descrição..."
                    className={cn(INPUT_CLASS, 'py-1.5 text-xs')}
                    value={editEventForm.descricao}
                    onChange={(e) => setEditEventForm({ ...editEventForm, descricao: e.target.value })}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {onDeleteEvent ? (
                      confirmDeleteEv ? (
                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={isBusy}
                            className="text-red-600 hover:bg-red-50"
                            onClick={async () => {
                              await onDeleteEvent(eventoAtual.id);
                              setEventoSelecionadoId(null);
                              setConfirmDeleteEv(false);
                              onClearInitialEvent?.();
                            }}
                          >
                            Confirmar exclusão
                          </Button>
                          <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmDeleteEv(false)}>
                            Cancelar
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => setConfirmDeleteEv(true)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Excluir evento
                        </Button>
                      )
                    ) : <span />}
                    {onEditEvent && (
                      <Button type="submit" variant="secondary" size="sm" disabled={isBusy}>
                        Salvar evento
                      </Button>
                    )}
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className={LABEL_CLASS}>Data</label>
              <input
                type="date"
                required
                className={INPUT_CLASS}
                value={reuniaoForm.inicio}
                onChange={(e) => setReuniaoForm({ ...reuniaoForm, inicio: e.target.value })}
              />
              {diaDerivadoReuniao && (
                <p className={cn('mt-1 text-[11px]', fimDeSemana ? 'text-[#C2410C]' : 'text-slate-500')}>
                  Dia da semana: <strong>{diaDerivadoReuniao}</strong>
                  {fimDeSemana ? ' (fim de semana — fora da grade padrão Seg–Sex)' : ''}
                </p>
              )}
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
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label className={cn(LABEL_CLASS, 'mb-0')}>
                Participantes ({incluirOutrosSetores ? 'toda a equipe' : currentUser.setor})
              </label>
              <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={incluirOutrosSetores}
                  onChange={(e) => setIncluirOutrosSetores(e.target.checked)}
                  className="accent-[#024ED7]"
                />
                Incluir outros setores
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              {(incluirOutrosSetores ? membrosAtivosTodos : membrosSetor).map((m) => {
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
                    {incluirOutrosSetores && m.setorId !== currentUser.setorId ? ` (${m.setor.split(' ')[0]})` : ''}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1.5 text-xs">
            {conflitosReuniao.length === 0 &&
              ocupados.length === 0 &&
              naoInformados.length === 0 &&
              reuniaoForm.participantes.length > 0 && (
                <p className="font-medium text-emerald-700">
                  Todos os convidados selecionados estão livres neste horário.
                </p>
              )}
            {conflitosReuniao.length > 0 && (
              <p className="text-red-700">
                <strong>Conflito com reunião já marcada:</strong> {conflitosReuniao.join(', ')}.
              </p>
            )}
            {ocupados.length > 0 && (
              <p className="text-[#C2410C]">
                <strong>Indisponível:</strong> {ocupados.join(', ')} (ocupado — motivo privado).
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

      {/* Modal: Todos os eventos do dia (+N) */}
      <Modal
        open={Boolean(diaModalIso)}
        onClose={() => setDiaModalIso(null)}
        title={diaModalIso ? `Eventos de ${formatDateFull(diaModalIso)}` : ''}
      >
        {diaModalIso && (
          <div className="space-y-2">
            {eventosNoDia(diaModalIso).map((ev) => {
              const meta = TIPO_META[ev.tipo] || TIPO_META.reuniao;
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => {
                    setDiaModalIso(null);
                    setEventoSelecionadoId(ev.id);
                  }}
                  className="w-full text-left rounded-lg border border-slate-200 bg-slate-50/70 p-3 hover:border-[#024ED7]/40 cursor-pointer flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{ev.titulo}</p>
                    {ev.horario && <p className="text-[11px] text-slate-500">{ev.horario}</p>}
                    {ev.tipo === 'prazo' && ev.atividadeResponsavel && (
                      <p className="text-[11px] text-slate-500 truncate">
                        Resp.: {ev.atividadeResponsavel}
                      </p>
                    )}
                  </div>
                  <Badge
                    tone={
                      ev.tipo === 'prazo'
                        ? ev.atrasada
                          ? 'rose'
                          : ev.concluida
                            ? 'emerald'
                            : meta.tone
                        : meta.tone
                    }
                  >
                    {ev.tipo === 'prazo'
                      ? ev.atrasada
                        ? 'Prazo atrasado'
                        : ev.concluida
                          ? 'Concluída'
                          : meta.label
                      : meta.label}
                  </Badge>
                </button>
              );
            })}
          </div>
        )}
      </Modal>
    </div>
  );
}
