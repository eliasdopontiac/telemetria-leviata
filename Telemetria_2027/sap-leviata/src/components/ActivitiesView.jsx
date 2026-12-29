import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  ExternalLink,
  FileCheck2,
  FileText,
  Flame,
  GanttChartSquare,
  GitBranch,
  LayoutGrid,
  Link2,
  List,
  Lock,
  MessageSquare,
  Package,
  Pencil,
  Plus,
  Search,
  Send,
  Trash2,
  Users
} from 'lucide-react';
import { getSetorById, SETORES_OFICIAIS } from '../data/estruturaEquipe';
import {
  hasGlobalAccess,
  isGestaoSetor,
  podeAlterarPrazoAtividade,
  podeCriarAtividade,
  podeExcluirAtividade,
  podeGerenciarAtividade,
  podeGerenciarEntregaCompartilhada
} from '../lib/permissions';
import { Badge, Button, Card, INPUT_CLASS, LABEL_CLASS, Modal } from './Ui';
import { MemberSelect } from './MemberSelect';
import { SharedDeliveryCard } from './SharedDeliveryCard';
import { AnnualWeeksView } from './AnnualWeeksView';
import { addDaysIso, cn, computeTimelineScale, formatDateShort, getCurrentLocalIso } from '../lib/cn';

const STATUS_META = {
  a_fazer: {
    label: 'A fazer',
    tone: 'neutral',
    columnClass: 'border-slate-200 bg-slate-100/80 border-t-[3px] border-t-slate-400',
    dotClass: 'bg-slate-400',
    titleClass: 'text-slate-700',
    countClass: 'bg-slate-200/80 text-slate-700',
    cardAccent: 'border-l-[3px] border-l-slate-300'
  },
  em_andamento: {
    label: 'Em andamento',
    tone: 'royal',
    columnClass: 'border-blue-200/80 bg-blue-50/55 border-t-[3px] border-t-[#024ED7]',
    dotClass: 'bg-[#024ED7]',
    titleClass: 'text-[#024ED7]',
    countClass: 'bg-[#024ED7]/12 text-[#024ED7]',
    cardAccent: 'border-l-[3px] border-l-[#024ED7]'
  },
  aguardando_material: {
    label: 'Aguardando material',
    tone: 'orange',
    columnClass: 'border-orange-200/80 bg-orange-50/55 border-t-[3px] border-t-[#FF6705]',
    dotClass: 'bg-[#FF6705]',
    titleClass: 'text-[#C2410C]',
    countClass: 'bg-orange-100 text-[#C2410C]',
    cardAccent: 'border-l-[3px] border-l-[#FF6705]'
  },
  concluida: {
    label: 'Concluída',
    tone: 'emerald',
    columnClass: 'border-emerald-200/80 bg-emerald-50/50 border-t-[3px] border-t-emerald-500',
    dotClass: 'bg-emerald-500',
    titleClass: 'text-emerald-800',
    countClass: 'bg-emerald-100 text-emerald-700',
    cardAccent: 'border-l-[3px] border-l-emerald-500'
  }
};

const PRIORIDADE_META = {
  critica: { label: 'Crítica', tone: 'rose' },
  alta: { label: 'Alta', tone: 'orange' },
  media: { label: 'Média', tone: 'sky' },
  baixa: { label: 'Baixa', tone: 'neutral' }
};

const HISTORICO_META = {
  entrega: { label: 'Entrega', tone: 'sky' },
  encerramento: { label: 'Encerramento', tone: 'emerald' },
  reabertura: { label: 'Reabertura', tone: 'orange' },
  resultado: { label: 'Resultado', tone: 'emerald' },
  prazo: { label: 'Prazo', tone: 'violet' },
  atribuicao: { label: 'Atribuição', tone: 'royal' },
  status: { label: 'Status', tone: 'neutral' },
  edicao: { label: 'Edição', tone: 'neutral' },
  criacao: { label: 'Criação', tone: 'neutral' }
};

const COLUNAS = ['a_fazer', 'em_andamento', 'aguardando_material', 'concluida'];

function MultiAssigneePicker({ members, selectedIds, isTodos, onToggleMember, onSetTodos, onClear }) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onSetTodos(!isTodos)}
          className={cn(
            'rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors',
            isTodos
              ? 'border-[#024ED7] bg-[#024ED7] text-white'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          )}
        >
          Todos do setor
        </button>
        <button
          type="button"
          onClick={onClear}
          className={cn(
            'rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors',
            !isTodos && selectedIds.length === 0
              ? 'border-slate-500 bg-slate-200 text-slate-800'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          )}
        >
          A definir
        </button>
        <span className="text-[11px] text-slate-400 ml-1">
          {isTodos
            ? 'Todos os membros'
            : selectedIds.length === 0
              ? 'Nenhum responsável definido'
              : `${selectedIds.length} selecionado${selectedIds.length > 1 ? 's' : ''}`}
        </span>
      </div>
      {!isTodos && (
        <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto rounded-lg border border-slate-200 bg-white p-2">
          {members.length === 0 ? (
            <span className="text-[11px] text-slate-400">Nenhum membro ativo neste setor.</span>
          ) : (
            members.map((m) => {
              const checked = selectedIds.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onToggleMember(m.id)}
                  className={cn(
                    'rounded-full border px-2.5 py-0.5 text-[11px] font-medium cursor-pointer transition-colors',
                    checked
                      ? 'border-[#024ED7] bg-[#024ED7]/10 text-[#024ED7]'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  )}
                >
                  {m.nome}
                  {m.subsetor && <span className="opacity-60"> · {m.subsetor}</span>}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

function DependencyPicker({ options, selectedIds, onToggle }) {
  const [filter, setFilter] = useState('');
  const q = filter.trim().toLowerCase();
  const filtered = !q
    ? options
    : options.filter((a) => `${a.codigo} ${a.titulo}`.toLowerCase().includes(q));
  return (
    <div className="space-y-1.5">
      <input
        type="text"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="Filtrar atividades por código ou título..."
        className={cn(INPUT_CLASS, 'py-1.5 text-xs')}
      />
      <div className="max-h-32 overflow-y-auto rounded-lg border border-slate-200 bg-white p-2 space-y-1">
        {filtered.length === 0 ? (
          <p className="text-[11px] text-slate-400">Nenhuma atividade encontrada.</p>
        ) : (
          filtered.map((a) => {
            const checked = selectedIds.includes(a.id);
            return (
              <label
                key={a.id}
                className={cn(
                  'flex items-center gap-2 rounded-md px-2 py-1 text-[11px] cursor-pointer',
                  checked ? 'bg-blue-50 text-[#024ED7]' : 'hover:bg-slate-50 text-slate-700'
                )}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggle(a.id)}
                  className="accent-[#024ED7]"
                />
                <span className="font-mono-tech font-semibold shrink-0">{a.codigo}</span>
                <span className="truncate">{a.titulo}</span>
              </label>
            );
          })
        )}
      </div>
    </div>
  );
}

export function ActivitiesView({
  currentUser,
  membros = [],
  visiveis,
  refDate = null,
  marcoData = null,
  isBusy = false,
  initialSelectedId = null,
  onSelectRecord,
  onCreateActivity,
  onEditActivity,
  onSaveResult,
  onDeleteActivity,
  onLifecycleAction,
  onUpdateStatus,
  onUpdateEtapa,
  onCreateSharedDelivery,
  onAddDeliveryStage,
  onRemoveDeliveryStage,
  onDeleteSharedDelivery,
  onAddChecklistItem,
  onRenameChecklistItem,
  onPromoteChecklistItem,
  onToggleChecklistItem,
  onMoveChecklistItem,
  onRemoveChecklistItem,
  onAddComment,
  onRemoveComment,
  onNavigate
}) {
  const today = refDate || getCurrentLocalIso();
  const marcoRef = marcoData || addDaysIso(today, 5);
  const defaultDeadline = addDaysIso(today, 7);
  const [escopo, setEscopo] = useState(
    currentUser.cargo === 'Membro' && currentUser.subsetor ? 'subsetor' : 'setor'
  );
  const [prazoFiltro, setPrazoFiltro] = useState('todos');
  const [prioridadeFiltro, setPrioridadeFiltro] = useState('todas');
  const [somenteCritico, setSomenteCritico] = useState(false);
  const [setorFiltro, setSetorFiltro] = useState('todos');
  const [busca, setBusca] = useState('');
  const [modo, setModo] = useState('quadro');
  const podeVerMapaAnual = isGestaoSetor(currentUser) || hasGlobalAccess(currentUser);
  const [agruparGantt, setAgruparGantt] = useState('flat');
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);
  const [modalNovo, setModalNovo] = useState(false);
  const [modalEntrega, setModalEntrega] = useState(false);
  const [selecionada, setSelecionada] = useState(initialSelectedId);
  const [confirmDeleteAt, setConfirmDeleteAt] = useState(false);
  const [novoChecklist, setNovoChecklist] = useState('');
  const [novoComentario, setNovoComentario] = useState('');
  const [editingStageId, setEditingStageId] = useState(null);
  const [stageDraft, setStageDraft] = useState({ texto: '', responsavel: '', responsavelId: null, prazo: '' });
  const [editMotivo, setEditMotivo] = useState('');
  const [editTitulo, setEditTitulo] = useState('');
  const [editDescricao, setEditDescricao] = useState('');
  const [editPrazo, setEditPrazo] = useState('');
  const [editRespIds, setEditRespIds] = useState([]);
  const [editRespTodos, setEditRespTodos] = useState(false);
  const [editPrioridade, setEditPrioridade] = useState('media');
  const [editCritico, setEditCritico] = useState(false);
  const [editDeps, setEditDeps] = useState([]);
  const [editDepNota, setEditDepNota] = useState('');
  const [editStatus, setEditStatus] = useState('');
  const [editSubsetor, setEditSubsetor] = useState('');
  const [editVisibilidade, setEditVisibilidade] = useState('setor');
  const [editCompartilhados, setEditCompartilhados] = useState([]);
  const [resTexto, setResTexto] = useState('');
  const [resLink, setResLink] = useState('');

  const [entregaForm, setEntregaForm] = useState({
    titulo: '',
    resumo: '',
    setoresEnvolvidos: ['mecanica-naval', 'eletrica'],
    requisitos: ''
  });

  const membrosAtivos = useMemo(() => membros.filter((m) => m.ativo !== false), [membros]);
  const defaultSetorCriacao = hasGlobalAccess(currentUser) ? 'eletrica' : currentUser.setorId;
  const defaultSubsetorCriacao =
    getSetorById(defaultSetorCriacao)?.subsetores[0] || currentUser.subsetor;

  const [form, setForm] = useState({
    titulo: '',
    setorId: defaultSetorCriacao,
    subsetor: hasGlobalAccess(currentUser) ? defaultSubsetorCriacao : currentUser.subsetor,
    visibilidade: 'setor',
    setoresCompartilhados: [],
    responsaveisIds: [],
    responsaveisTodos: false,
    prioridade: 'media',
    caminhoCritico: false,
    dependeDe: [],
    dependenciaNota: '',
    prazo: defaultDeadline,
    descricao: ''
  });

  const setorFormInfo = getSetorById(form.setorId) || { subsetores: [form.subsetor || currentUser.subsetor] };
  const elegiveisCriacao = useMemo(() => {
    const allowed = new Set([form.setorId, ...(form.setoresCompartilhados || [])]);
    return membrosAtivos.filter((m) => allowed.has(m.setorId));
  }, [membrosAtivos, form.setorId, form.setoresCompartilhados]);

  useEffect(() => {
    setEscopo(currentUser.cargo === 'Membro' && currentUser.subsetor ? 'subsetor' : 'setor');
    if (!podeVerMapaAnual) {
      setModo((prev) => (prev === 'mapa-anual' ? 'quadro' : prev));
    }
    const targetSetor = hasGlobalAccess(currentUser) ? 'eletrica' : currentUser.setorId;
    const targetSetorInfo = getSetorById(targetSetor);
    setForm((prev) => ({
      ...prev,
      setorId: targetSetor,
      subsetor:
        hasGlobalAccess(currentUser)
          ? targetSetorInfo?.subsetores[0] || 'Potência'
          : currentUser.subsetor,
      setoresCompartilhados: [],
      responsaveisIds: [],
      responsaveisTodos: false
    }));
  }, [currentUser.id, currentUser.cargo, currentUser.setorId, currentUser.subsetor, podeVerMapaAnual]);

  useEffect(() => {
    if (initialSelectedId) setSelecionada(initialSelectedId);
  }, [initialSelectedId]);

  const q = busca.trim().toLowerCase();
  const filtradas = visiveis.atividades.filter((item) => {
    if (hasGlobalAccess(currentUser) && setorFiltro !== 'todos') {
      const nosCompartilhados = (item.setoresCompartilhados || []).includes(setorFiltro);
      if (item.setorId !== setorFiltro && !nosCompartilhados) return false;
    }
    if (
      !hasGlobalAccess(currentUser) &&
      escopo === 'subsetor' &&
      item.setorId === currentUser.setorId &&
      item.subsetor &&
      item.subsetor !== currentUser.subsetor
    ) {
      return false;
    }
    if (prazoFiltro === 'aguardando' && item.status !== 'aguardando_material') return false;
    if (prazoFiltro === 'proximos' &&
      (!item.prazo || item.prazo < today || item.prazo > addDaysIso(today, 7) || item.status === 'concluida')) return false;
    if (prazoFiltro === 'atrasadas' &&
      (!item.prazo || item.prazo >= today || item.status === 'concluida')) return false;
    if (prioridadeFiltro !== 'todas' && (item.prioridade || 'media') !== prioridadeFiltro) {
      return false;
    }
    if (somenteCritico && !item.caminhoCritico) {
      return false;
    }
    if (q) {
      const hay = `${item.codigo} ${item.titulo} ${item.responsavel} ${item.subsetor}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const atividadeAtual = selecionada
    ? visiveis.atividades.find((a) => a.id === selecionada) || null
    : null;

  useEffect(() => {
    if (atividadeAtual) {
      setEditTitulo(atividadeAtual.titulo || '');
      setEditDescricao(atividadeAtual.descricao || '');
      setEditPrazo(atividadeAtual.prazo || '');
      setEditRespIds(atividadeAtual.responsaveisIds || []);
      setEditRespTodos(Boolean(atividadeAtual.responsaveisTodos));
      setEditPrioridade(atividadeAtual.prioridade || 'media');
      setEditCritico(Boolean(atividadeAtual.caminhoCritico));
      setEditDeps(atividadeAtual.dependeDe || []);
      setEditDepNota(atividadeAtual.dependenciaNota || '');
      setEditStatus(atividadeAtual.status || 'a_fazer');
      setEditSubsetor(atividadeAtual.subsetor || '');
      setEditVisibilidade(atividadeAtual.visibilidade || 'setor');
      setEditCompartilhados(atividadeAtual.setoresCompartilhados || []);
      setResTexto(atividadeAtual.resultado || '');
      setResLink(atividadeAtual.linkResultado || '');
      setEditMotivo('');
      setEditingStageId(null);
      setConfirmDeleteAt(false);
    }
  }, [
    atividadeAtual?.id,
    atividadeAtual?.titulo,
    atividadeAtual?.descricao,
    atividadeAtual?.prazo,
    (atividadeAtual?.responsaveisIds || []).join(','),
    atividadeAtual?.responsaveisTodos,
    atividadeAtual?.prioridade,
    atividadeAtual?.caminhoCritico,
    (atividadeAtual?.dependeDe || []).join(','),
    atividadeAtual?.dependenciaNota,
    atividadeAtual?.resultado,
    atividadeAtual?.linkResultado,
    atividadeAtual?.status,
    atividadeAtual?.subsetor,
    atividadeAtual?.visibilidade,
    (atividadeAtual?.setoresCompartilhados || []).join(',')
  ]);

  function openActivity(id) {
    setSelecionada(id);
    onSelectRecord?.(id);
  }

  function closeActivity() {
    setSelecionada(null);
    setConfirmDeleteAt(false);
    onSelectRecord?.(null);
  }

  function comprasDaAtividade(id) {
    return visiveis.compras.filter((c) => c.atividadeId === id);
  }

  function toggleSetorForm(setorId) {
    setForm((prev) => {
      const exists = prev.setoresCompartilhados.includes(setorId);
      return {
        ...prev,
        setoresCompartilhados: exists
          ? prev.setoresCompartilhados.filter((id) => id !== setorId)
          : [...prev.setoresCompartilhados, setorId]
      };
    });
  }

  function toggleSetorEdit(setorId) {
    setEditCompartilhados((prev) =>
      prev.includes(setorId) ? prev.filter((id) => id !== setorId) : [...prev, setorId]
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.titulo.trim()) return;
    const ok = await onCreateActivity(form);
    if (!ok) return;
    const resetSetor = hasGlobalAccess(currentUser) ? 'eletrica' : currentUser.setorId;
    const resetSub =
      hasGlobalAccess(currentUser)
        ? getSetorById(resetSetor)?.subsetores[0] || 'Potência'
        : currentUser.subsetor;
    setForm({
      titulo: '',
      setorId: resetSetor,
      subsetor: resetSub,
      visibilidade: 'setor',
      setoresCompartilhados: [],
      responsaveisIds: [],
      responsaveisTodos: false,
      prioridade: 'media',
      caminhoCritico: false,
      dependeDe: [],
      dependenciaNota: '',
      prazo: defaultDeadline,
      descricao: ''
    });
    setModalNovo(false);
  }

  async function handleSubmitEntrega(e) {
    e.preventDefault();
    if (!entregaForm.titulo.trim() || entregaForm.setoresEnvolvidos.length < 2) return;
    const ok = await onCreateSharedDelivery?.(entregaForm);
    if (!ok) return;
    setEntregaForm({
      titulo: '',
      resumo: '',
      setoresEnvolvidos: ['mecanica-naval', 'eletrica'],
      requisitos: ''
    });
    setModalEntrega(false);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#024ED7]">
            {currentUser.setor}{currentUser.subsetor ? ` › ${currentUser.subsetor}` : ''}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Atividades
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setModo('quadro')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer',
                modo === 'quadro' ? 'bg-[#024ED7]/10 text-[#024ED7]' : 'text-slate-600 hover:text-slate-900'
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Quadro
            </button>
            <button
              type="button"
              onClick={() => setModo('lista')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer',
                modo === 'lista' ? 'bg-[#024ED7]/10 text-[#024ED7]' : 'text-slate-600 hover:text-slate-900'
              )}
            >
              <List className="h-3.5 w-3.5" />
              Lista
            </button>
            <button
              type="button"
              onClick={() => setModo('cronograma')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer',
                modo === 'cronograma' ? 'bg-[#024ED7]/10 text-[#024ED7]' : 'text-slate-600 hover:text-slate-900'
              )}
            >
              <GanttChartSquare className="h-3.5 w-3.5" />
              Cronograma
            </button>
            {podeVerMapaAnual && (
              <button
                type="button"
                onClick={() => setModo('mapa-anual')}
                aria-pressed={modo === 'mapa-anual'}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer',
                  modo === 'mapa-anual' ? 'bg-[#024ED7]/10 text-[#024ED7]' : 'text-slate-600 hover:text-slate-900'
                )}
              >
                <CalendarDays className="h-3.5 w-3.5" />
                Mapa anual
              </button>
            )}
          </div>
          {podeCriarAtividade(currentUser) && (
            <Button variant="primary" onClick={() => setModalNovo(true)}>
              <Plus className="h-4 w-4" />
              Nova atividade
            </Button>
          )}
        </div>
      </div>

      {/* Filtros junto ao conteúdo */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="relative flex-1 max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              className={cn(INPUT_CLASS, 'pl-9 py-1.5 text-xs')}
              placeholder="Buscar por código, título ou responsável..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          {hasGlobalAccess(currentUser) && (
            <select
              className={cn(INPUT_CLASS, 'sm:w-52 py-1.5 text-xs')}
              value={setorFiltro}
              onChange={(e) => setSetorFiltro(e.target.value)}
            >
              <option value="todos">Todos os setores</option>
              {SETORES_OFICIAIS.map((s) => (
                <option key={s.id} value={s.id}>{s.nome}</option>
              ))}
            </select>
          )}
          <select
            className={cn(INPUT_CLASS, 'sm:w-44 py-1.5 text-xs')}
            value={prioridadeFiltro}
            onChange={(e) => setPrioridadeFiltro(e.target.value)}
          >
            <option value="todas">Todas prioridades</option>
            <option value="critica">Crítica</option>
            <option value="alta">Alta</option>
            <option value="media">Média</option>
            <option value="baixa">Baixa</option>
          </select>
          <button
            type="button"
            onClick={() => setSomenteCritico((v) => !v)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap',
              somenteCritico
                ? 'border-rose-300 bg-rose-50 text-rose-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            )}
          >
            <Flame className="h-3.5 w-3.5" />
            Caminho crítico
          </button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          {!hasGlobalAccess(currentUser) && (
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'setor', label: `Todo o setor (${currentUser.setor})` },
                ...(currentUser.subsetor
                  ? [{ id: 'subsetor', label: `Meu subsetor (${currentUser.subsetor})` }]
                  : [])
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setEscopo(tab.id)}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-medium cursor-pointer transition-colors',
                    escopo === tab.id
                      ? 'border-[#024ED7]/30 bg-[#024ED7]/10 text-[#024ED7]'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'todos', label: 'Todos os prazos' },
            { id: 'proximos', label: 'Prazos próximos' },
            { id: 'atrasadas', label: 'Atrasadas' },
            { id: 'aguardando', label: 'Aguardando material' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPrazoFiltro(tab.id)}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-medium cursor-pointer transition-colors',
                prazoFiltro === tab.id
                  ? 'border-orange-200 bg-orange-50 text-[#C2410C]'
                  : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
        </div>
      </div>

      {modo === 'quadro' ? (
        <div
          role="region"
          aria-label="Colunas do Kanban"
          className="grid min-w-0 auto-cols-[86%] grid-flow-col items-start gap-3 overflow-x-auto overscroll-x-contain pb-3 snap-x snap-proximity sm:auto-cols-[48%] lg:gap-4 xl:grid-flow-row xl:grid-cols-4 xl:overflow-visible xl:pb-0"
        >
          {COLUNAS.map((statusKey) => {
            const meta = STATUS_META[statusKey];
            const cards = filtradas.filter((a) => a.status === statusKey);
            return (
              <div
                key={statusKey}
                onDragOver={(e) => {
                  if (!draggedId) return;
                  e.preventDefault();
                  setDragOverCol(statusKey);
                }}
                onDragLeave={() => {
                  if (dragOverCol === statusKey) setDragOverCol(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const id = e.dataTransfer.getData('text/plain') || draggedId;
                  setDragOverCol(null);
                  setDraggedId(null);
                  if (!id) return;
                  const card = visiveis.atividades.find((a) => a.id === id);
                  if (card && card.status !== statusKey && podeGerenciarAtividade(currentUser, card)) {
                    onUpdateStatus?.(id, statusKey);
                  }
                }}
                className={cn(
                  'min-w-0 snap-start rounded-xl border p-3 space-y-3 transition-all',
                  meta.columnClass,
                  dragOverCol === statusKey && 'ring-2 ring-[#024ED7]/40'
                )}
              >
                <div className="flex items-center justify-between px-1">
                  <span className={cn('inline-flex items-center gap-2 text-xs font-semibold', meta.titleClass)}>
                    <span className={cn('h-2 w-2 rounded-full', meta.dotClass)} />
                    {meta.label}
                  </span>
                  <span className={cn('rounded-full px-2 py-0.5 font-mono-tech text-[11px] font-semibold', meta.countClass)}>
                    {cards.length}
                  </span>
                </div>
                <div
                  role="region"
                  aria-label={`Atividades: ${meta.label}`}
                  tabIndex={cards.length > 0 ? 0 : undefined}
                  className="max-h-[clamp(14rem,55dvh,32rem)] space-y-3 overflow-y-auto pl-0.5 pr-2 pt-0.5 pb-0.5 [scrollbar-gutter:stable] xl:max-h-[clamp(16rem,calc(100dvh-16rem),48rem)]"
                >
                {cards.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-300/80 bg-white/60 px-3 py-6 text-center text-xs text-slate-400">
                    Sem atividades
                  </p>
                ) : (
                  cards.map((item) => {
                    const compras = comprasDaAtividade(item.id);
                    const pendentes = compras.filter((c) => c.status !== 'entregue').length;
                    const atrasada = Boolean(item.prazo && item.prazo < today && item.status !== 'concluida');
                    const prazoCurto = Boolean(
                      !atrasada &&
                        item.prazo &&
                        item.prazo >= today &&
                        item.prazo <= addDaysIso(today, 3) &&
                        item.status !== 'concluida'
                    );
                    const checklistTotal = item.checklist?.length || 0;
                    const checklistFeitas = item.checklist?.filter((c) => c.concluida).length || 0;
                    const checklistTone =
                      checklistTotal > 0 && checklistFeitas === checklistTotal
                        ? 'emerald'
                        : checklistFeitas > 0
                          ? 'royal'
                          : 'neutral';
                    const compartilhados = item.setoresCompartilhados || [];
                    const podeArrastar = podeGerenciarAtividade(currentUser, item);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        draggable={podeArrastar}
                        onDragStart={(e) => {
                          setDraggedId(item.id);
                          e.dataTransfer.setData('text/plain', item.id);
                        }}
                        onDragEnd={() => {
                          setDraggedId(null);
                          setDragOverCol(null);
                        }}
                        onClick={() => openActivity(item.id)}
                        className={cn(
                          'surface-card surface-card-hover w-full rounded-lg p-3.5 text-left cursor-pointer',
                          atrasada ? 'border-l-[3px] border-l-rose-500' : meta.cardAccent,
                          draggedId === item.id && 'opacity-50'
                        )}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="font-mono-tech text-[10px] text-slate-400">
                            {item.codigo}
                          </span>
                          {item.visibilidade === 'subsetor' ? (
                            <Badge tone="violet">
                              <Lock className="h-2.5 w-2.5" />
                              {item.subsetor}
                            </Badge>
                          ) : (
                            <Badge tone="neutral">
                              <Users className="h-2.5 w-2.5" />
                              Setor
                            </Badge>
                          )}
                        </div>
                        <p className="mt-2 text-sm font-semibold text-slate-900 leading-snug">
                          {item.titulo}
                        </p>
                        <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                          <span className="truncate">{item.responsavel}</span>
                          <span
                            className={cn(
                              'font-mono-tech shrink-0',
                              atrasada
                                ? 'rounded border border-rose-200 bg-rose-50 px-1.5 py-0.5 font-semibold text-rose-700'
                                : prazoCurto
                                  ? 'rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 font-semibold text-amber-700'
                                  : 'text-slate-600'
                            )}
                          >
                            {formatDateShort(item.prazo)}
                          </span>
                        </div>
                        {(pendentes > 0 ||
                          item.ataId ||
                          checklistTotal > 0 ||
                          compartilhados.length > 0 ||
                          item.prioridade === 'critica' ||
                          item.prioridade === 'alta' ||
                          item.caminhoCritico ||
                          (item.dependeDe || []).length > 0 ||
                          item.resultado ||
                          item.linkResultado) && (
                          <div className="mt-2.5 flex flex-wrap gap-1.5 pt-2.5 border-t border-slate-100">
                            {(item.prioridade === 'critica' || item.prioridade === 'alta') && (
                              <Badge tone={PRIORIDADE_META[item.prioridade].tone}>
                                {PRIORIDADE_META[item.prioridade].label}
                              </Badge>
                            )}
                            {item.caminhoCritico && (
                              <Badge tone="rose">
                                <Flame className="h-2.5 w-2.5" />
                                Crítico
                              </Badge>
                            )}
                            {(() => {
                              const depsPendentes = (item.dependeDe || []).filter((depId) => {
                                const dep = visiveis.atividades.find((a) => a.id === depId);
                                return dep && dep.status !== 'concluida';
                              }).length;
                              if (depsPendentes === 0) return null;
                              return (
                                <Badge tone="orange">
                                  <GitBranch className="h-3 w-3" />
                                  {depsPendentes} dep.
                                </Badge>
                              );
                            })()}
                            {(item.resultado || item.linkResultado) && (
                              <Badge tone="emerald">
                                <FileCheck2 className="h-3 w-3" />
                                Resultado
                              </Badge>
                            )}
                            {checklistTotal > 0 && (
                              <Badge tone={checklistTone}>
                                <CheckSquare className="h-3 w-3" />
                                {checklistFeitas}/{checklistTotal}
                              </Badge>
                            )}
                            {pendentes > 0 && (
                              <Badge tone="orange">
                                <Package className="h-3 w-3" />
                                {pendentes} compra{pendentes > 1 ? 's' : ''}
                              </Badge>
                            )}
                            {item.ataId && (
                              <Badge tone="sky">
                                <FileText className="h-3 w-3" />
                                Ata
                              </Badge>
                            )}
                            {compartilhados.length > 0 && (
                              <Badge tone="royal">
                                <Link2 className="h-3 w-3" />
                                {compartilhados.map((sid) => getSetorById(sid)?.nome.split(' ')[0] || sid).join(', ')}
                              </Badge>
                            )}
                          </div>
                        )}
                      </button>
                    );
                  })
                )}
                </div>
              </div>
            );
          })}
        </div>
      ) : modo === 'lista' ? (
        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Código</th>
                  <th className="px-4 py-3 font-semibold">Atividade</th>
                  <th className="px-4 py-3 font-semibold">Subsetor</th>
                  <th className="px-4 py-3 font-semibold">Responsável</th>
                  <th className="px-4 py-3 font-semibold">Prazo</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtradas.map((item) => {
                  const meta = STATUS_META[item.status] || STATUS_META.a_fazer;
                  return (
                    <tr
                      key={item.id}
                      onClick={() => openActivity(item.id)}
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3 font-mono-tech text-xs text-slate-500">
                        {item.codigo}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>{item.titulo}</span>
                          {item.prioridade && PRIORIDADE_META[item.prioridade] && (
                            <Badge tone={PRIORIDADE_META[item.prioridade].tone}>
                              {PRIORIDADE_META[item.prioridade].label}
                            </Badge>
                          )}
                          {item.caminhoCritico && (
                            <Badge tone="rose">
                              <Flame className="h-2.5 w-2.5" />
                              Crítico
                            </Badge>
                          )}
                          {(item.resultado || item.linkResultado) && (
                            <Badge tone="emerald">
                              <FileCheck2 className="h-3 w-3" />
                              Resultado
                            </Badge>
                          )}
                          {(item.setoresCompartilhados || []).length > 0 && (
                            <Badge tone="royal">
                              <Link2 className="h-3 w-3" />
                              {item.setoresCompartilhados
                                .map((sid) => getSetorById(sid)?.nome.split(' ')[0] || sid)
                                .join(', ')}
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{item.subsetor || 'Geral do setor'}</td>
                      <td className="px-4 py-3 text-slate-600">{item.responsavel}</td>
                      <td className="px-4 py-3 font-mono-tech text-xs text-slate-600">
                        {formatDateShort(item.prazo)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : modo === 'mapa-anual' && podeVerMapaAnual ? (
        <AnnualWeeksView
          atividades={filtradas}
          todasAtividades={visiveis.atividades}
          hoje={today}
          onOpenActivity={openActivity}
        />
      ) : (
        <Card className="space-y-4">
          {(() => {
            const scale = computeTimelineScale(
              [
                marcoRef,
                ...filtradas.flatMap((i) => [i.inicio, i.prazo])
              ].filter(Boolean),
              2
            );
            const marcoPct = scale.percentOf(marcoRef);
            const groups =
              agruparGantt === 'setor'
                ? SETORES_OFICIAIS.map((s) => ({
                    key: s.id,
                    label: s.nome,
                    items: filtradas.filter((i) => i.setorId === s.id)
                  })).filter((g) => g.items.length > 0)
                : [{ key: 'all', label: null, items: filtradas }];

            return (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-semibold uppercase tracking-wider">
                    Cronograma ({hasGlobalAccess(currentUser) ? 'Todos os setores' : currentUser.setor} ·{' '}
                    {formatDateShort(scale.minIso)} — {formatDateShort(scale.maxIso)})
                  </span>
                  <div className="flex items-center gap-3">
                    <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                      <button
                        type="button"
                        onClick={() => setAgruparGantt('flat')}
                        className={cn(
                          'rounded px-2 py-0.5 text-[11px] font-medium cursor-pointer',
                          agruparGantt === 'flat' ? 'bg-white text-[#024ED7] shadow-2xs' : 'text-slate-500'
                        )}
                      >
                        Linear
                      </button>
                      <button
                        type="button"
                        onClick={() => setAgruparGantt('setor')}
                        className={cn(
                          'rounded px-2 py-0.5 text-[11px] font-medium cursor-pointer',
                          agruparGantt === 'setor' ? 'bg-white text-[#024ED7] shadow-2xs' : 'text-slate-500'
                        )}
                      >
                        Por setor
                      </button>
                    </div>
                    <span className="font-mono-tech text-[#FF6705]">
                      Marco: Teste {formatDateShort(marcoRef)}
                    </span>
                  </div>
                </div>

                <div className="space-y-4">
                  {groups.map((group) => (
                    <div key={group.key} className="space-y-3">
                      {group.label && (
                        <p className="text-xs font-semibold text-slate-700 border-b border-slate-100 pb-1">
                          {group.label}
                        </p>
                      )}
                      {group.items.map((item) => {
                        const meta = STATUS_META[item.status] || STATUS_META.a_fazer;
                        const startIso = item.inicio || item.prazo || marcoRef;
                        const endIso = item.prazo || startIso;
                        const { leftPct, widthPct } = scale.spanPercent(startIso, endIso);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => openActivity(item.id)}
                            className="w-full text-left space-y-1.5 cursor-pointer hover:opacity-90"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="font-medium text-slate-900">
                                <span className="font-mono-tech text-slate-400 mr-2">{item.codigo}</span>
                                {item.titulo}
                              </span>
                              <div className="flex items-center gap-2">
                                <span className="font-mono-tech text-[11px] text-slate-500">
                                  {formatDateShort(startIso)} → {formatDateShort(endIso)}
                                </span>
                                <Badge tone={meta.tone}>{meta.label}</Badge>
                              </div>
                            </div>
                            <div className="relative h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className={cn(
                                  'absolute top-0 bottom-0 rounded-full',
                                  item.status === 'concluida' && 'bg-emerald-500',
                                  item.status === 'em_andamento' && 'bg-[#024ED7]',
                                  item.status === 'aguardando_material' && 'bg-[#FF6705]',
                                  item.status === 'a_fazer' && 'bg-slate-400'
                                )}
                                style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                              />
                              <div
                                className="absolute top-0 bottom-0 w-0.5 bg-[#FF6705]"
                                style={{ left: `${marcoPct}%` }}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </>
            );
          })()}
        </Card>
      )}

      {/* Entregas compartilhadas entre setores técnicos */}
      {(visiveis.entregasCompartilhadas?.length > 0 ||
        (onCreateSharedDelivery && podeGerenciarEntregaCompartilhada(currentUser))) && (
        <div className="space-y-3 pt-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Link2 className="h-4 w-4 text-[#024ED7]" />
              Entregas compartilhadas entre setores
            </h2>
            {podeGerenciarEntregaCompartilhada(currentUser) && onCreateSharedDelivery && (
              <Button variant="secondary" size="sm" onClick={() => setModalEntrega(true)}>
                <Plus className="h-3.5 w-3.5" />
                Nova entrega compartilhada
              </Button>
            )}
          </div>
          {(visiveis.entregasCompartilhadas || []).map((entrega) => (
            <SharedDeliveryCard
              key={entrega.id}
              entrega={entrega}
              currentUser={currentUser}
              isBusy={isBusy}
              onUpdateEtapa={onUpdateEtapa}
              onAddEtapa={onAddDeliveryStage}
              onRemoveEtapa={onRemoveDeliveryStage}
              onDeleteEntrega={onDeleteSharedDelivery}
              marcoData={marcoRef}
            />
          ))}
        </div>
      )}

      {/* Modal de criação */}
      <Modal
        open={modalNovo}
        onClose={() => setModalNovo(false)}
        title="Nova atividade"
        subtitle={
          hasGlobalAccess(currentUser)
            ? 'Escolha o setor principal e, se necessário, compartilhe com outros setores.'
            : `Será criada no setor ${currentUser.setor} (pode ser compartilhada com outros setores).`
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Título</label>
            <input
              required
              className={INPUT_CLASS}
              placeholder="Ex.: Organizar roteiro de gravação"
              value={form.titulo}
              onChange={(e) => setForm({ ...form, titulo: e.target.value })}
            />
          </div>
          {hasGlobalAccess(currentUser) && (
            <div>
              <label className={LABEL_CLASS}>Setor principal</label>
              <select
                className={INPUT_CLASS}
                value={form.setorId}
                onChange={(e) => {
                  const nextSetor = e.target.value;
                  const nextInfo = getSetorById(nextSetor);
                  setForm((prev) => ({
                    ...prev,
                    setorId: nextSetor,
                    subsetor: nextInfo?.subsetores[0] || '',
                    setoresCompartilhados: prev.setoresCompartilhados.filter((sid) => sid !== nextSetor),
                    responsaveisIds: [],
                    responsaveisTodos: false
                  }));
                }}
              >
                {SETORES_OFICIAIS.map((s) => (
                  <option key={s.id} value={s.id}>{s.nome}</option>
                ))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Subsetor</label>
              <select
                className={INPUT_CLASS}
                value={form.subsetor}
                onChange={(e) => setForm({ ...form, subsetor: e.target.value })}
              >
                <option value="">Geral do setor</option>
                {setorFormInfo.subsetores.map((sub) => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Visibilidade</label>
              <select
                className={INPUT_CLASS}
                value={form.visibilidade}
                onChange={(e) => setForm({ ...form, visibilidade: e.target.value })}
              >
                <option value="setor">Compartilhada com o setor</option>
                <option value="subsetor">Exclusiva do subsetor</option>
              </select>
            </div>
          </div>
          <div>
            <label className={LABEL_CLASS}>Compartilhar com outros setores (opcional)</label>
            <div className="flex flex-wrap gap-1.5">
              {SETORES_OFICIAIS.filter((s) => s.id !== form.setorId).map((s) => {
                const checked = form.setoresCompartilhados.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleSetorForm(s.id)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-medium cursor-pointer transition-colors',
                      checked
                        ? 'border-[#024ED7] bg-[#024ED7]/10 text-[#024ED7]'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    )}
                  >
                    {s.nome}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <label className={LABEL_CLASS}>Responsáveis</label>
            <MultiAssigneePicker
              members={elegiveisCriacao}
              selectedIds={form.responsaveisIds}
              isTodos={form.responsaveisTodos}
              onToggleMember={(id) =>
                setForm((prev) => ({
                  ...prev,
                  responsaveisTodos: false,
                  responsaveisIds: prev.responsaveisIds.includes(id)
                    ? prev.responsaveisIds.filter((x) => x !== id)
                    : [...prev.responsaveisIds, id]
                }))
              }
              onSetTodos={(v) =>
                setForm((prev) => ({ ...prev, responsaveisTodos: v, responsaveisIds: [] }))
              }
              onClear={() =>
                setForm((prev) => ({ ...prev, responsaveisTodos: false, responsaveisIds: [] }))
              }
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className={LABEL_CLASS}>Prioridade</label>
              <select
                className={INPUT_CLASS}
                value={form.prioridade}
                onChange={(e) => setForm({ ...form, prioridade: e.target.value })}
              >
                <option value="critica">Crítica</option>
                <option value="alta">Alta</option>
                <option value="media">Média</option>
                <option value="baixa">Baixa</option>
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Prazo</label>
              <input
                type="date"
                className={INPUT_CLASS}
                value={form.prazo}
                onChange={(e) => setForm({ ...form, prazo: e.target.value })}
              />
            </div>
            <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700 cursor-pointer h-[38px]">
              <input
                type="checkbox"
                checked={form.caminhoCritico}
                onChange={(e) => setForm({ ...form, caminhoCritico: e.target.checked })}
                className="accent-rose-600"
              />
              Caminho crítico
            </label>
          </div>
          <div>
            <label className={LABEL_CLASS}>Depende de (atividades predecessoras)</label>
            <DependencyPicker
              options={visiveis.atividades}
              selectedIds={form.dependeDe}
              onToggle={(id) =>
                setForm((prev) => ({
                  ...prev,
                  dependeDe: prev.dependeDe.includes(id)
                    ? prev.dependeDe.filter((x) => x !== id)
                    : [...prev.dependeDe, id]
                }))
              }
            />
            <input
              className={cn(INPUT_CLASS, 'mt-2 py-1.5 text-xs')}
              placeholder="Dependência externa (opcional, ex.: Regulamento, Dados Elétrica)"
              value={form.dependenciaNota}
              onChange={(e) => setForm({ ...form, dependenciaNota: e.target.value })}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Descrição</label>
            <textarea
              rows={3}
              className={INPUT_CLASS}
              value={form.descricao}
              onChange={(e) => setForm({ ...form, descricao: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setModalNovo(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={isBusy}>
              Criar atividade
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal de detalhe */}
      <Modal
        open={Boolean(atividadeAtual)}
        onClose={closeActivity}
        title={atividadeAtual?.titulo || ''}
        subtitle={
          atividadeAtual
            ? [atividadeAtual.codigo, atividadeAtual.subsetor || 'Geral do setor', atividadeAtual.responsavel].filter(Boolean).join(' · ')
            : ''
        }
      >
        {atividadeAtual && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {atividadeAtual.visibilidade === 'subsetor' ? (
                <Badge tone="violet">
                  <Lock className="h-3 w-3" />
                  Exclusiva de {atividadeAtual.subsetor}
                </Badge>
              ) : (
                <Badge tone="neutral">
                  <Users className="h-3 w-3" />
                  Compartilhada com {currentUser.setor}
                </Badge>
              )}
              {atividadeAtual.entregaRegistrada && (
                <Badge tone="sky">
                  <CheckCircle2 className="h-3 w-3" />
                  Entrega registrada ({formatDateShort(atividadeAtual.entregaRegistrada.data)})
                </Badge>
              )}
              {atividadeAtual.encerradaEm && (
                <Badge tone="emerald">
                  <CheckCircle2 className="h-3 w-3" />
                  Encerrada em {formatDateShort(atividadeAtual.encerradaEm)}
                </Badge>
              )}
              {(atividadeAtual.setoresCompartilhados || []).length > 0 && (
                <Badge tone="royal">
                  <Link2 className="h-3 w-3" />
                  Compartilhada com:{' '}
                  {atividadeAtual.setoresCompartilhados
                    .map((sid) => getSetorById(sid)?.nome || sid)
                    .join(', ')}
                </Badge>
              )}
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              {atividadeAtual.descricao || 'Sem observações registradas.'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {atividadeAtual.prioridade && PRIORIDADE_META[atividadeAtual.prioridade] && (
                <Badge tone={PRIORIDADE_META[atividadeAtual.prioridade].tone}>
                  Prioridade: {PRIORIDADE_META[atividadeAtual.prioridade].label}
                </Badge>
              )}
              {atividadeAtual.caminhoCritico && (
                <Badge tone="rose">
                  <Flame className="h-3 w-3" />
                  Caminho crítico
                </Badge>
              )}
            </div>

            {/* Dependências entre atividades */}
            {((atividadeAtual.dependeDe || []).length > 0 || atividadeAtual.dependenciaNota) && (
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                  <GitBranch className="h-3.5 w-3.5 text-[#024ED7]" />
                  Dependências
                </p>
                <div className="space-y-1.5">
                  {(atividadeAtual.dependeDe || []).map((depId) => {
                    const dep = visiveis.atividades.find((a) => a.id === depId);
                    if (!dep) return null;
                    const pronta = dep.status === 'concluida';
                    return (
                      <button
                        key={dep.id}
                        type="button"
                        onClick={() => openActivity(dep.id)}
                        className="w-full flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-left text-xs hover:border-[#024ED7]/40 cursor-pointer"
                      >
                        <span className="min-w-0 truncate">
                          <span className="font-mono-tech font-semibold text-slate-500 mr-1.5">{dep.codigo}</span>
                          {dep.titulo}
                        </span>
                        <Badge tone={pronta ? 'emerald' : 'orange'}>
                          {pronta ? 'Concluída' : STATUS_META[dep.status]?.label || 'Pendente'}
                        </Badge>
                      </button>
                    );
                  })}
                  {atividadeAtual.dependenciaNota && (
                    <p className="text-[11px] text-slate-500">
                      Dependência externa: <strong className="text-slate-700">{atividadeAtual.dependenciaNota}</strong>
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Resultados / Entregas da atividade */}
            {onSaveResult && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await onSaveResult(atividadeAtual.id, {
                    resultado: resTexto,
                    linkResultado: resLink
                  });
                }}
                className="rounded-lg border border-emerald-200/80 bg-emerald-50/40 p-3.5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-900">
                    <FileCheck2 className="h-3.5 w-3.5 text-emerald-700" />
                    Resultados e conclusões
                  </span>
                  {atividadeAtual.resultadoAtualizadoPor && (
                    <span className="text-[10px] text-emerald-800/70">
                      Atualizado por {atividadeAtual.resultadoAtualizadoPor}
                      {atividadeAtual.resultadoAtualizadoEm
                        ? ` em ${formatDateShort(atividadeAtual.resultadoAtualizadoEm)}`
                        : ''}
                    </span>
                  )}
                </div>
                <textarea
                  aria-label="Resultados e conclusões"
                  rows={3}
                  className={cn(INPUT_CLASS, 'bg-white text-xs')}
                  placeholder="Registre aqui os achados, decisões, conclusões da pesquisa ou resumo do que foi entregue..."
                  value={resTexto}
                  onChange={(e) => setResTexto(e.target.value)}
                />
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    aria-label="Link do resultado"
                    className={cn(INPUT_CLASS, 'bg-white text-xs flex-1')}
                    placeholder="Link do documento, Drive, CAD ou PDF (https://...)"
                    value={resLink}
                    onChange={(e) => setResLink(e.target.value)}
                  />
                  {resLink && /^https?:\/\//i.test(resLink.trim()) && (
                    <a
                      href={resLink.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-50 shrink-0"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Abrir link
                    </a>
                  )}
                </div>
                <div className="flex justify-end">
                  <Button type="submit" variant="primary" size="sm" disabled={isBusy}>
                    Salvar resultado
                  </Button>
                </div>
              </form>
            )}

            {/* Painel de gestão (Líder, Gerente ou Capitão para prazo) */}
            {(() => {
              const gerencia = podeGerenciarAtividade(currentUser, atividadeAtual);
              const alteraPrazo = podeAlterarPrazoAtividade(currentUser, atividadeAtual);
              const podeExcluir = podeExcluirAtividade(currentUser, atividadeAtual);
              const setoresPermitidos = new Set([atividadeAtual.setorId, ...editCompartilhados]);
              const elegiveis = membrosAtivos.filter((m) => setoresPermitidos.has(m.setorId));
              const subsetoresAt = getSetorById(atividadeAtual.setorId)?.subsetores || [atividadeAtual.subsetor];

              if (!gerencia && !alteraPrazo) {
                return (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500 flex items-center gap-2">
                    <Lock className="h-3.5 w-3.5 shrink-0" />
                    Marque o que você fez no checklist. O Líder ou Gerente registra a entrega.
                  </div>
                );
              }

              return (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onEditActivity?.(atividadeAtual.id, {
                      titulo: gerencia ? editTitulo : undefined,
                      descricao: gerencia ? editDescricao : undefined,
                      subsetor: gerencia ? editSubsetor : undefined,
                      visibilidade: gerencia ? editVisibilidade : undefined,
                      setoresCompartilhados: gerencia ? editCompartilhados : undefined,
                      prioridade: gerencia ? editPrioridade : undefined,
                      caminhoCritico: gerencia ? editCritico : undefined,
                      dependeDe: gerencia ? editDeps : undefined,
                      dependenciaNota: gerencia ? editDepNota : undefined,
                      prazo: editPrazo || atividadeAtual.prazo,
                      responsaveisIds: gerencia ? editRespIds : undefined,
                      responsaveisTodos: gerencia ? editRespTodos : undefined,
                      status: editStatus || atividadeAtual.status,
                      motivo: editMotivo
                    });
                    setEditMotivo('');
                  }}
                  className="rounded-lg border border-blue-200/80 bg-blue-50/40 p-3.5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-800">
                      Editar atividade ({gerencia ? 'gestão do setor' : 'Capitão — alteração de prazo'})
                    </p>
                    {podeExcluir && onDeleteActivity && (
                      <div className="flex items-center gap-1.5">
                        {confirmDeleteAt ? (
                          <>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={isBusy}
                              className="text-red-600 hover:bg-red-50"
                              onClick={async () => {
                                await onDeleteActivity(atividadeAtual.id);
                                closeActivity();
                              }}
                            >
                              Confirmar exclusão
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setConfirmDeleteAt(false)}
                            >
                              Cancelar
                            </Button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteAt(true)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-red-600 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Excluir atividade
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  {gerencia && (
                    <div className="space-y-2.5">
                      <div>
                        <label className={LABEL_CLASS}>Título</label>
                        <input
                          required
                          className={INPUT_CLASS}
                          value={editTitulo}
                          onChange={(e) => setEditTitulo(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Descrição</label>
                        <textarea
                          rows={2}
                          className={INPUT_CLASS}
                          value={editDescricao}
                          onChange={(e) => setEditDescricao(e.target.value)}
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className={LABEL_CLASS}>Subsetor</label>
                          <select
                            className={INPUT_CLASS}
                            value={editSubsetor}
                            onChange={(e) => setEditSubsetor(e.target.value)}
                          >
                            <option value="">Geral do setor</option>
                            {subsetoresAt.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className={LABEL_CLASS}>Visibilidade</label>
                          <select
                            className={INPUT_CLASS}
                            value={editVisibilidade}
                            onChange={(e) => setEditVisibilidade(e.target.value)}
                          >
                            <option value="setor">Compartilhada no setor</option>
                            <option value="subsetor">Exclusiva do subsetor</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Compartilhar com outros setores</label>
                        <div className="flex flex-wrap gap-1.5">
                          {SETORES_OFICIAIS.filter((s) => s.id !== atividadeAtual.setorId).map((s) => {
                            const checked = editCompartilhados.includes(s.id);
                            return (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => toggleSetorEdit(s.id)}
                                className={cn(
                                  'rounded-full border px-2.5 py-0.5 text-[11px] font-medium cursor-pointer transition-colors',
                                  checked
                                    ? 'border-[#024ED7] bg-[#024ED7]/10 text-[#024ED7]'
                                    : 'border-slate-200 bg-white text-slate-600'
                                )}
                              >
                                {s.nome}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                    <div>
                      <label className={LABEL_CLASS}>Prazo</label>
                      <input
                        type="date"
                        className={INPUT_CLASS}
                        value={editPrazo}
                        onChange={(e) => setEditPrazo(e.target.value)}
                      />
                    </div>
                    {gerencia && (
                      <div>
                        <label className={LABEL_CLASS}>Prioridade</label>
                        <select
                          className={INPUT_CLASS}
                          value={editPrioridade}
                          onChange={(e) => setEditPrioridade(e.target.value)}
                        >
                          <option value="critica">Crítica</option>
                          <option value="alta">Alta</option>
                          <option value="media">Média</option>
                          <option value="baixa">Baixa</option>
                        </select>
                      </div>
                    )}
                    {gerencia && (
                      <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 cursor-pointer h-[38px]">
                        <input
                          type="checkbox"
                          checked={editCritico}
                          onChange={(e) => setEditCritico(e.target.checked)}
                          className="accent-rose-600"
                        />
                        Caminho crítico
                      </label>
                    )}
                  </div>
                  {gerencia && (
                    <div>
                      <label className={LABEL_CLASS}>Responsáveis</label>
                      <MultiAssigneePicker
                        members={elegiveis}
                        selectedIds={editRespIds}
                        isTodos={editRespTodos}
                        onToggleMember={(id) => {
                          setEditRespTodos(false);
                          setEditRespIds((prev) =>
                            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                          );
                        }}
                        onSetTodos={(v) => {
                          setEditRespTodos(v);
                          setEditRespIds([]);
                        }}
                        onClear={() => {
                          setEditRespTodos(false);
                          setEditRespIds([]);
                        }}
                      />
                    </div>
                  )}
                  {gerencia && (
                    <div>
                      <label className={LABEL_CLASS}>Dependências</label>
                      <DependencyPicker
                        options={visiveis.atividades.filter((a) => a.id !== atividadeAtual.id)}
                        selectedIds={editDeps}
                        onToggle={(id) =>
                          setEditDeps((prev) =>
                            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                          )
                        }
                      />
                      <input
                        className={cn(INPUT_CLASS, 'mt-2 py-1.5 text-xs bg-white')}
                        placeholder="Dependência externa (opcional)"
                        value={editDepNota}
                        onChange={(e) => setEditDepNota(e.target.value)}
                      />
                    </div>
                  )}
                  {gerencia && (
                    <div>
                      <label className={LABEL_CLASS}>Status operacional</label>
                      <select
                        className={INPUT_CLASS}
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value)}
                      >
                        {COLUNAS.map((statusKey) => (
                          <option key={statusKey} value={statusKey}>
                            {STATUS_META[statusKey].label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div>
                    <label className={LABEL_CLASS}>Motivo da alteração / ação (salvo no histórico)</label>
                    <input
                      className={INPUT_CLASS}
                      placeholder="Ex.: Aguardando entrega da fábrica (obrigatório para reabrir)"
                      value={editMotivo}
                      onChange={(e) => setEditMotivo(e.target.value)}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {gerencia && onLifecycleAction ? (
                      <div className="flex flex-wrap gap-1.5">
                        {atividadeAtual.status !== 'concluida' && !atividadeAtual.entregaRegistrada && (
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => {
                              onLifecycleAction(atividadeAtual.id, { acao: 'entrega', motivo: editMotivo });
                              setEditMotivo('');
                            }}
                          >
                            Registrar entrega
                          </Button>
                        )}
                        {atividadeAtual.status !== 'concluida' ? (
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => {
                              onLifecycleAction(atividadeAtual.id, { acao: 'encerramento', motivo: editMotivo });
                              setEditMotivo('');
                            }}
                          >
                            Encerrar atividade
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => {
                              onLifecycleAction(atividadeAtual.id, { acao: 'reabertura', motivo: editMotivo });
                              setEditMotivo('');
                            }}
                          >
                            Reabrir atividade
                          </Button>
                        )}
                      </div>
                    ) : (
                      <span />
                    )}
                    <Button type="submit" variant="primary" size="sm" disabled={isBusy}>
                      Salvar alteração
                    </Button>
                  </div>
                </form>
              );
            })()}

            {/* Histórico de alterações */}
            {(atividadeAtual.historico || []).length > 0 && (
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Histórico de decisões
                </p>
                {(atividadeAtual.historico || []).map((h) => {
                  const meta = HISTORICO_META[h.tipo] || null;
                  return (
                    <div key={h.id} className="text-[11px] text-slate-600 border-l-2 border-[#024ED7]/40 pl-2.5 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {meta && <Badge tone={meta.tone}>{meta.label}</Badge>}
                        <span className="text-slate-800">{h.descricao}</span>
                      </div>
                      <p className="text-[10px] text-slate-400">
                        {h.autor} · {formatDateShort(h.data)}
                        {h.motivo && !h.descricao.includes(h.motivo) ? ` · Motivo: ${h.motivo}` : ''}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
            {(() => {
              const relacionadas = comprasDaAtividade(atividadeAtual.id);
              const todasEntregues =
                relacionadas.length > 0 && relacionadas.every((c) => c.status === 'entregue');
              return (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800">Compras vinculadas</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelecionada(null);
                        onNavigate('compras');
                      }}
                      className="text-xs font-medium text-[#024ED7] hover:underline cursor-pointer"
                    >
                      Abrir Compras
                    </button>
                  </div>
                  {relacionadas.length === 0 ? (
                    <p className="text-xs text-slate-400">Nenhuma compra vinculada.</p>
                  ) : (
                    relacionadas.map((c) => (
                      <div key={c.id} className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-700 truncate">{c.item}</span>
                        <Badge tone={c.status === 'entregue' ? 'emerald' : 'orange'}>
                          {c.quantidadeRecebida}/{c.quantidadeTotal}
                        </Badge>
                      </div>
                    ))
                  )}
                  {todasEntregues && atividadeAtual.status !== 'concluida' && podeGerenciarAtividade(currentUser, atividadeAtual) && (
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={isBusy}
                      className="w-full mt-2"
                      onClick={() =>
                        onLifecycleAction
                          ? onLifecycleAction(atividadeAtual.id, {
                              acao: 'encerramento',
                              motivo: 'Todas as compras vinculadas entregues'
                            })
                          : onUpdateStatus(atividadeAtual.id, 'concluida')
                      }
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Encerrar atividade
                    </Button>
                  )}
                </div>
              );
            })()}

            {/* Checklist de etapas */}
            {(() => {
              const checklist = atividadeAtual.checklist || [];
              const concluidas = checklist.filter((c) => c.concluida).length;
              return (
                <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                      <CheckSquare className="h-3.5 w-3.5 text-[#024ED7]" />
                      Checklist
                    </span>
                    <span className="font-mono-tech text-[11px] text-slate-500">
                      {concluidas} de {checklist.length} concluídas
                    </span>
                  </div>

                  {checklist.length > 0 && (
                    <div className="space-y-1.5">
                      {checklist.map((etapa, idx) => {
                        const isEditing = editingStageId === etapa.id;
                        const podeEditarEtapa =
                          podeGerenciarAtividade(currentUser, atividadeAtual) ||
                          podeAlterarPrazoAtividade(currentUser, atividadeAtual);
                        return (
                          <div
                            key={etapa.id}
                            className="rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-2 space-y-2"
                          >
                            {isEditing ? (
                              <form
                                onSubmit={async (e) => {
                                  e.preventDefault();
                                  const ok = await onRenameChecklistItem?.(atividadeAtual.id, etapa.id, stageDraft);
                                  if (ok) setEditingStageId(null);
                                }}
                                className="space-y-2"
                              >
                                <input
                                  required
                                  className={cn(INPUT_CLASS, 'py-1 text-xs')}
                                  value={stageDraft.texto}
                                  onChange={(e) => setStageDraft({ ...stageDraft, texto: e.target.value })}
                                />
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  <div className="space-y-1">
                                    <MemberSelect
                                      members={membrosAtivos.filter((m) => {
                                        const setoresPermitidos = new Set([
                                          atividadeAtual.setorId,
                                          ...(atividadeAtual.setoresCompartilhados || [])
                                        ]);
                                        return setoresPermitidos.has(m.setorId);
                                      })}
                                      value={stageDraft.responsavel}
                                      onChange={(nome, member) =>
                                        setStageDraft((prev) => ({
                                          ...prev,
                                          responsavel: nome,
                                          responsavelId: member?.id || null
                                        }))
                                      }
                                      placeholder="Responsável da etapa..."
                                    />
                                    {stageDraft.responsavel && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setStageDraft((prev) => ({
                                            ...prev,
                                            responsavel: '',
                                            responsavelId: null
                                          }))
                                        }
                                        className="text-[10px] text-slate-500 hover:text-slate-700 cursor-pointer"
                                      >
                                        Limpar responsável
                                      </button>
                                    )}
                                  </div>
                                  <input
                                    type="date"
                                    className={cn(INPUT_CLASS, 'py-1 text-xs self-start')}
                                    value={stageDraft.prazo}
                                    onChange={(e) => setStageDraft({ ...stageDraft, prazo: e.target.value })}
                                  />
                                </div>
                                <div className="flex justify-end gap-1.5">
                                  <Button variant="ghost" size="sm" onClick={() => setEditingStageId(null)}>
                                    Cancelar
                                  </Button>
                                  <Button type="submit" variant="primary" size="sm">
                                    Salvar
                                  </Button>
                                </div>
                              </form>
                            ) : (
                              <div className="flex items-start justify-between gap-2">
                                <label className="flex items-start gap-2 text-xs text-slate-800 cursor-pointer flex-1 min-w-0">
                                  <input
                                    type="checkbox"
                                    checked={etapa.concluida}
                                    onChange={() => onToggleChecklistItem(atividadeAtual.id, etapa.id)}
                                    className="mt-0.5 accent-[#024ED7]"
                                  />
                                  <span className="min-w-0">
                                    <span className={cn(etapa.concluida && 'line-through text-slate-400')}>
                                      {etapa.texto}
                                    </span>
                                    {(etapa.responsavel || etapa.prazo) && (
                                      <span className="block text-[10px] text-slate-500 mt-0.5">
                                        {etapa.responsavel ? `${etapa.responsavel}` : ''}
                                        {etapa.responsavel && etapa.prazo ? ' · ' : ''}
                                        {etapa.prazo ? `prazo ${formatDateShort(etapa.prazo)}` : ''}
                                      </span>
                                    )}
                                    {etapa.atividadeVinculadaCodigo && (
                                      <span className="inline-flex mt-1">
                                        <Badge tone="sky">{etapa.atividadeVinculadaCodigo}</Badge>
                                      </span>
                                    )}
                                    {etapa.concluida && etapa.concluidaPor && (
                                      <span className="block text-[10px] text-slate-400 mt-0.5">
                                        Marcada por {etapa.concluidaPor} em {formatDateShort(etapa.concluidaEm)}
                                      </span>
                                    )}
                                  </span>
                                </label>
                                <div className="flex items-center gap-0.5 shrink-0">
                                  {podeEditarEtapa && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingStageId(etapa.id);
                                        setStageDraft({
                                          texto: etapa.texto,
                                          responsavel: etapa.responsavel || '',
                                          responsavelId: etapa.responsavelId || null,
                                          prazo: etapa.prazo || ''
                                        });
                                      }}
                                      title="Editar etapa"
                                      aria-label="Editar etapa"
                                      className="p-1 text-slate-400 hover:text-[#024ED7] cursor-pointer"
                                    >
                                      <Pencil className="h-3 w-3" />
                                    </button>
                                  )}
                                  {podeEditarEtapa && onPromoteChecklistItem && !etapa.atividadeVinculadaId && (
                                    <button
                                      type="button"
                                      onClick={() => onPromoteChecklistItem?.(atividadeAtual.id, etapa.id)}
                                      title="Virar atividade vinculada"
                                      aria-label="Virar atividade vinculada"
                                      className="p-1 text-slate-400 hover:text-[#024ED7] cursor-pointer"
                                    >
                                      <ArrowUpRight className="h-3 w-3" />
                                    </button>
                                  )}
                                  {onMoveChecklistItem && <>
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => onMoveChecklistItem(atividadeAtual.id, etapa.id, -1)}
                                    aria-label="Subir etapa"
                                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowUp className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === checklist.length - 1}
                                    onClick={() => onMoveChecklistItem(atividadeAtual.id, etapa.id, 1)}
                                    aria-label="Descer etapa"
                                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowDown className="h-3 w-3" />
                                  </button>
                                  </>}
                                  <button
                                    type="button"
                                    onClick={() => onRemoveChecklistItem(atividadeAtual.id, etapa.id)}
                                    aria-label="Remover etapa"
                                    className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!novoChecklist.trim()) return;
                      onAddChecklistItem(atividadeAtual.id, novoChecklist);
                      setNovoChecklist('');
                    }}
                    className="flex gap-2"
                  >
                    <input
                      className={cn(INPUT_CLASS, 'py-1.5 text-xs')}
                      placeholder="Adicionar etapa..."
                      value={novoChecklist}
                      onChange={(e) => setNovoChecklist(e.target.value)}
                    />
                    <Button type="submit" variant="secondary" size="sm">
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </form>
                </div>
              );
            })()}

            {/* Comentários na atividade */}
            {(() => {
              const comentarios = atividadeAtual.comentarios || [];
              return (
                <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                    <MessageSquare className="h-3.5 w-3.5 text-[#024ED7]" />
                    Comentários ({comentarios.length})
                  </span>

                  {comentarios.length === 0 ? (
                    <p className="text-xs text-slate-400">Nenhum comentário registrado ainda.</p>
                  ) : (
                    <div className="space-y-2">
                      {comentarios.map((cm) => {
                        const podeRemoverCm =
                          onRemoveComment &&
                          (cm.autorId === currentUser.id ||
                            (cm.autor && cm.autor.startsWith(currentUser.nome)) ||
                            podeGerenciarAtividade(currentUser, atividadeAtual) ||
                            hasGlobalAccess(currentUser));
                        return (
                          <div key={cm.id} className="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                            <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500">
                              <span className="font-semibold text-slate-700">{cm.autor}</span>
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono-tech">{formatDateShort(cm.data)}</span>
                                {podeRemoverCm && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => onRemoveComment(atividadeAtual.id, cm.id)}
                                    aria-label="Excluir comentário"
                                    className="text-slate-400 hover:text-red-600 cursor-pointer"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                            <p className="mt-1 text-xs text-slate-700 leading-relaxed">{cm.texto}</p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!novoComentario.trim()) return;
                      onAddComment(atividadeAtual.id, novoComentario);
                      setNovoComentario('');
                    }}
                    className="flex gap-2"
                  >
                    <input
                      className={cn(INPUT_CLASS, 'py-1.5 text-xs')}
                      placeholder="Escrever comentário..."
                      value={novoComentario}
                      onChange={(e) => setNovoComentario(e.target.value)}
                    />
                    <Button type="submit" variant="primary" size="sm">
                      <Send className="h-3.5 w-3.5" />
                    </Button>
                  </form>
                </div>
              );
            })()}
          </div>
        )}
      </Modal>

      {/* Modal: Nova entrega compartilhada */}
      <Modal
        open={modalEntrega}
        onClose={() => setModalEntrega(false)}
        title="Nova entrega compartilhada"
        subtitle="Selecione ao menos dois setores que trabalharão juntos nas etapas."
      >
        <form onSubmit={handleSubmitEntrega} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Título</label>
            <input
              required
              className={INPUT_CLASS}
              placeholder="Ex.: Integração do painel com sensores"
              value={entregaForm.titulo}
              onChange={(e) => setEntregaForm({ ...entregaForm, titulo: e.target.value })}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Resumo</label>
            <textarea
              rows={2}
              className={INPUT_CLASS}
              value={entregaForm.resumo}
              onChange={(e) => setEntregaForm({ ...entregaForm, resumo: e.target.value })}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Setores envolvidos (mín. 2)</label>
            <div className="flex flex-wrap gap-1.5">
              {SETORES_OFICIAIS.map((s) => {
                const checked = entregaForm.setoresEnvolvidos.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() =>
                      setEntregaForm((prev) => ({
                        ...prev,
                        setoresEnvolvidos: checked
                          ? prev.setoresEnvolvidos.filter((id) => id !== s.id)
                          : [...prev.setoresEnvolvidos, s.id]
                      }))
                    }
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-medium cursor-pointer transition-colors',
                      checked
                        ? 'border-[#024ED7] bg-[#024ED7]/10 text-[#024ED7]'
                        : 'border-slate-200 bg-white text-slate-600'
                    )}
                  >
                    {s.nome}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <label className={LABEL_CLASS}>Requisitos compartilhados (1 por linha)</label>
            <textarea
              rows={3}
              className={INPUT_CLASS}
              placeholder="Ex.: Vedação IP65&#10;Acesso rápido aos fusíveis"
              value={entregaForm.requisitos}
              onChange={(e) => setEntregaForm({ ...entregaForm, requisitos: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setModalEntrega(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={isBusy || entregaForm.setoresEnvolvidos.length < 2}
            >
              Criar entrega
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
