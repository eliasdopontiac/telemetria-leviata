import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  CheckCircle2,
  CheckSquare,
  FileText,
  GanttChartSquare,
  LayoutGrid,
  List,
  Lock,
  MessageSquare,
  Package,
  Pencil,
  Plus,
  Send,
  Trash2,
  Users
} from 'lucide-react';
import { DEMO_TODAY, getSetorById, SETORES_OFICIAIS } from '../data/mockData';
import {
  podeAlterarPrazoAtividade,
  podeCriarAtividade,
  podeGerenciarAtividade
} from '../lib/permissions';
import { Badge, Button, Card, INPUT_CLASS, LABEL_CLASS, Modal } from './Ui';
import { MemberSelect } from './MemberSelect';
import { SharedDeliveryCard } from './SharedDeliveryCard';
import { cn, formatDateShort } from '../lib/cn';

const STATUS_META = {
  a_fazer: { label: 'A fazer', tone: 'neutral' },
  em_andamento: { label: 'Em andamento', tone: 'royal' },
  aguardando_material: { label: 'Aguardando material', tone: 'orange' },
  concluida: { label: 'Concluída', tone: 'emerald' }
};

const COLUNAS = ['a_fazer', 'em_andamento', 'aguardando_material', 'concluida'];

export function ActivitiesView({
  currentUser,
  membros = [],
  visiveis,
  isBusy = false,
  initialSelectedId = null,
  onSelectRecord,
  onCreateActivity,
  onEditActivity,
  onUpdateStatus,
  onUpdateEtapa,
  onAddChecklistItem,
  onRenameChecklistItem,
  onPromoteChecklistItem,
  onToggleChecklistItem,
  onMoveChecklistItem,
  onRemoveChecklistItem,
  onAddComment,
  onNavigate
}) {
  const [escopo, setEscopo] = useState(currentUser.cargo === 'Membro' ? 'subsetor' : 'setor');
  const [prazoFiltro, setPrazoFiltro] = useState('todos');
  const [modo, setModo] = useState('quadro');
  const [agruparGantt, setAgruparGantt] = useState('flat');
  const [modalNovo, setModalNovo] = useState(false);
  const [selecionada, setSelecionada] = useState(initialSelectedId);
  const [novoChecklist, setNovoChecklist] = useState('');
  const [novoComentario, setNovoComentario] = useState('');
  const [editingStageId, setEditingStageId] = useState(null);
  const [stageDraft, setStageDraft] = useState({ texto: '', responsavel: '', prazo: '' });
  const [editMotivo, setEditMotivo] = useState('');
  const [editPrazo, setEditPrazo] = useState('');
  const [editResp, setEditResp] = useState('');
  const [editStatus, setEditStatus] = useState('');

  const setorInfo = getSetorById(currentUser.setorId) || { subsetores: [currentUser.subsetor] };
  const membrosAtivos = useMemo(() => membros.filter((m) => m.ativo !== false), [membros]);
  const elegiveisCriacao = useMemo(() => {
    if (currentUser.cargo === 'Capitão') return membrosAtivos.filter((m) => m.setorId !== 'equipe');
    return membrosAtivos.filter((m) => m.setorId === currentUser.setorId);
  }, [membrosAtivos, currentUser]);

  const [form, setForm] = useState({
    titulo: '',
    setorId: currentUser.cargo === 'Capitão' ? 'eletrica' : currentUser.setorId,
    subsetor: currentUser.subsetor,
    visibilidade: 'setor',
    responsavel: elegiveisCriacao[0]?.nome || currentUser.nome,
    prazo: '2027-01-28',
    descricao: ''
  });

  useEffect(() => {
    setEscopo(currentUser.cargo === 'Membro' ? 'subsetor' : 'setor');
    const firstEligible = elegiveisCriacao[0];
    setForm((prev) => ({
      ...prev,
      setorId: currentUser.cargo === 'Capitão' ? (firstEligible?.setorId || 'eletrica') : currentUser.setorId,
      subsetor: currentUser.cargo === 'Capitão' ? (firstEligible?.subsetor || 'Potência') : currentUser.subsetor,
      responsavel: firstEligible?.nome || currentUser.nome
    }));
  }, [currentUser.id, currentUser.cargo, currentUser.setorId, currentUser.subsetor, currentUser.nome, elegiveisCriacao]);

  useEffect(() => {
    if (initialSelectedId) setSelecionada(initialSelectedId);
  }, [initialSelectedId]);

  const filtradas = visiveis.atividades.filter((item) => {
    if (currentUser.cargo !== 'Capitão' && escopo === 'subsetor' && item.subsetor !== currentUser.subsetor) {
      return false;
    }
    if (prazoFiltro === 'aguardando' && item.status !== 'aguardando_material') return false;
    if (prazoFiltro === 'proximos') {
      if (!item.prazo) return false;
      return item.prazo <= '2027-01-20' && item.status !== 'concluida';
    }
    if (prazoFiltro === 'atrasadas') {
      return Boolean(item.prazo && item.prazo < DEMO_TODAY && item.status !== 'concluida');
    }
    return true;
  });

  const atividadeAtual = selecionada
    ? visiveis.atividades.find((a) => a.id === selecionada) || null
    : null;

  useEffect(() => {
    if (atividadeAtual) {
      setEditPrazo(atividadeAtual.prazo || '');
      setEditResp(atividadeAtual.responsavel || '');
      setEditStatus(atividadeAtual.status || 'a_fazer');
      setEditMotivo('');
      setEditingStageId(null);
    }
  }, [atividadeAtual?.id]);

  function openActivity(id) {
    setSelecionada(id);
    onSelectRecord?.(id);
  }

  function closeActivity() {
    setSelecionada(null);
    onSelectRecord?.(null);
  }

  function comprasDaAtividade(id) {
    return visiveis.compras.filter((c) => c.atividadeId === id);
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!form.titulo.trim()) return;
    onCreateActivity(form);
    setForm({
      titulo: '',
      setorId: currentUser.cargo === 'Capitão' ? 'eletrica' : currentUser.setorId,
      subsetor: currentUser.subsetor,
      visibilidade: 'setor',
      responsavel: elegiveisCriacao[0]?.nome || currentUser.nome,
      prazo: '2027-01-28',
      descricao: ''
    });
    setModalNovo(false);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#024ED7]">
            {currentUser.setor} › {currentUser.subsetor}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Atividades
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'setor', label: `Todo o setor (${currentUser.setor})` },
            { id: 'subsetor', label: `Meu subsetor (${currentUser.subsetor})` }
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

      {modo === 'quadro' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {COLUNAS.map((statusKey) => {
            const meta = STATUS_META[statusKey];
            const cards = filtradas.filter((a) => a.status === statusKey);
            return (
              <div
                key={statusKey}
                className="rounded-xl border border-slate-200 bg-slate-100/70 p-3 space-y-3"
              >
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-semibold text-slate-700">{meta.label}</span>
                  <span className="font-mono-tech text-[11px] text-slate-500">{cards.length}</span>
                </div>
                {cards.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-300 bg-white/50 px-3 py-6 text-center text-xs text-slate-400">
                    Sem atividades
                  </p>
                ) : (
                  cards.map((item) => {
                    const compras = comprasDaAtividade(item.id);
                    const pendentes = compras.filter((c) => c.status !== 'entregue').length;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openActivity(item.id)}
                        className="surface-card surface-card-hover w-full rounded-lg p-3.5 text-left cursor-pointer"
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
                          <span className="font-mono-tech shrink-0 text-slate-600">
                            {formatDateShort(item.prazo)}
                          </span>
                        </div>
                        {(pendentes > 0 || item.ataId || (item.checklist && item.checklist.length > 0)) && (
                          <div className="mt-2.5 flex flex-wrap gap-1.5 pt-2.5 border-t border-slate-100">
                            {item.checklist && item.checklist.length > 0 && (
                              <Badge tone="neutral">
                                <CheckSquare className="h-3 w-3" />
                                {item.checklist.filter((c) => c.concluida).length}/{item.checklist.length}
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
                          </div>
                        )}
                      </button>
                    );
                  })
                )}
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
                      <td className="px-4 py-3 font-medium text-slate-900">{item.titulo}</td>
                      <td className="px-4 py-3 text-slate-600">{item.subsetor}</td>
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
      ) : (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span className="font-semibold uppercase tracking-wider">
              Cronograma ({currentUser.cargo === 'Capitão' ? 'Todos os setores' : currentUser.setor} · Janeiro 2027)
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
              <span className="font-mono-tech text-[#FF6705]">Marco: Teste 20/01</span>
            </div>
          </div>
          {(() => {
            const groups =
              agruparGantt === 'setor'
                ? SETORES_OFICIAIS.map((s) => ({
                    key: s.id,
                    label: s.nome,
                    items: filtradas.filter((i) => i.setorId === s.id)
                  })).filter((g) => g.items.length > 0)
                : [{ key: 'all', label: null, items: filtradas }];
            const marcoPct = ((20 - 4) / 26) * 100;

            return (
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
                      const startDay = Number((item.inicio || '2027-01-06').split('-')[2]) || 6;
                      const endDay = Number((item.prazo || '2027-01-20').split('-')[2]) || 20;
                      const leftPct = Math.max(0, ((startDay - 4) / 26) * 100);
                      const widthPct = Math.max(4, ((Math.max(startDay, endDay) - startDay + 1) / 26) * 100);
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
                                {formatDateShort(item.inicio || '2027-01-06')} → {formatDateShort(item.prazo)}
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
            );
          })()}
        </Card>
      )}

      {/* Entregas compartilhadas entre setores técnicos */}
      {visiveis.entregasCompartilhadas && visiveis.entregasCompartilhadas.length > 0 && (
        <div className="space-y-3 pt-2">
          {visiveis.entregasCompartilhadas.map((entrega) => (
            <SharedDeliveryCard
              key={entrega.id}
              entrega={entrega}
              currentUser={currentUser}
              onUpdateEtapa={onUpdateEtapa}
              marcoData="2027-01-20"
            />
          ))}
        </div>
      )}

      {/* Modal de criação */}
      <Modal
        open={modalNovo}
        onClose={() => setModalNovo(false)}
        title="Nova atividade"
        subtitle={`Será criada no setor ${currentUser.setor}.`}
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Subsetor</label>
              <select
                className={INPUT_CLASS}
                value={form.subsetor}
                onChange={(e) => setForm({ ...form, subsetor: e.target.value })}
              >
                {setorInfo.subsetores.map((sub) => (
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Responsável (elegíveis)</label>
              <MemberSelect
                members={elegiveisCriacao}
                value={form.responsavel}
                onChange={(nome, member) =>
                  setForm((prev) => ({
                    ...prev,
                    responsavel: nome,
                    setorId: member?.setorId || prev.setorId,
                    subsetor:
                      currentUser.cargo === 'Capitão'
                        ? member?.subsetor || prev.subsetor
                        : prev.subsetor
                  }))
                }
                placeholder="Buscar membro ativo..."
              />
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
            ? `${atividadeAtual.codigo} · ${atividadeAtual.subsetor} · ${atividadeAtual.responsavel}`
            : ''
        }
      >
        {atividadeAtual && (
          <div className="space-y-4">
            <div className="flex gap-2">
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
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              {atividadeAtual.descricao || 'Sem observações registradas.'}
            </p>
            {/* Painel de gestão (Líder, Gerente ou Capitão para prazo) */}
            {(() => {
              const gerencia = podeGerenciarAtividade(currentUser, atividadeAtual);
              const alteraPrazo = podeAlterarPrazoAtividade(currentUser, atividadeAtual);
              const elegiveis = membrosAtivos.filter((m) => m.setorId === atividadeAtual.setorId);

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
                      prazo: editPrazo || atividadeAtual.prazo,
                      responsavel: editResp || atividadeAtual.responsavel,
                      status: editStatus || atividadeAtual.status,
                      motivo: editMotivo
                    });
                    setEditMotivo('');
                  }}
                  className="rounded-lg border border-blue-200/80 bg-blue-50/40 p-3.5 space-y-3"
                >
                  <p className="text-xs font-semibold text-slate-800">
                    Editar atividade ({gerencia ? 'gestão do setor' : 'Capitão — alteração de prazo'})
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
                        <label className={LABEL_CLASS}>Responsável (elegíveis)</label>
                        <MemberSelect
                          members={elegiveis}
                          value={editResp}
                          onChange={(nome) => setEditResp(nome)}
                          placeholder="Buscar membro ativo..."
                        />
                      </div>
                    )}
                  </div>
                  {gerencia && (
                    <div>
                      <label className={LABEL_CLASS}>Status (entrega / encerramento / reabertura)</label>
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
                    <label className={LABEL_CLASS}>Motivo da alteração (salvo no histórico)</label>
                    <input
                      className={INPUT_CLASS}
                      placeholder="Ex.: Aguardando entrega da fábrica"
                      value={editMotivo}
                      onChange={(e) => setEditMotivo(e.target.value)}
                    />
                  </div>
                  <div className="flex justify-end">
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
                {(atividadeAtual.historico || []).map((h) => (
                  <div key={h.id} className="text-[11px] text-slate-600 border-l-2 border-[#024ED7]/40 pl-2.5">
                    <p className="text-slate-800">{h.descricao}</p>
                    <p className="text-[10px] text-slate-400">
                      {h.autor} · {formatDateShort(h.data)}
                    </p>
                  </div>
                ))}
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
                      onClick={() => onUpdateStatus(atividadeAtual.id, 'concluida')}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Confirmar conclusão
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
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  onRenameChecklistItem?.(atividadeAtual.id, etapa.id, stageDraft);
                                  setEditingStageId(null);
                                }}
                                className="space-y-2"
                              >
                                <input
                                  required
                                  className={cn(INPUT_CLASS, 'py-1 text-xs')}
                                  value={stageDraft.texto}
                                  onChange={(e) => setStageDraft({ ...stageDraft, texto: e.target.value })}
                                />
                                <div className="grid grid-cols-2 gap-2">
                                  <select
                                    className={cn(INPUT_CLASS, 'py-1 text-xs')}
                                    value={stageDraft.responsavel}
                                    onChange={(e) => setStageDraft({ ...stageDraft, responsavel: e.target.value })}
                                  >
                                    <option value="">Sem responsável específico</option>
                                    {membrosAtivos
                                      .filter((m) => m.setorId === atividadeAtual.setorId)
                                      .map((m) => (
                                        <option key={m.id} value={m.nome}>{m.nome}</option>
                                      ))}
                                  </select>
                                  <input
                                    type="date"
                                    className={cn(INPUT_CLASS, 'py-1 text-xs')}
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
                                  {podeEditarEtapa && !etapa.atividadeVinculadaId && (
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
                      {comentarios.map((cm) => (
                        <div key={cm.id} className="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                          <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500">
                            <span className="font-semibold text-slate-700">{cm.autor}</span>
                            <span className="font-mono-tech">{formatDateShort(cm.data)}</span>
                          </div>
                          <p className="mt-1 text-xs text-slate-700 leading-relaxed">{cm.texto}</p>
                        </div>
                      ))}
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
    </div>
  );
}
