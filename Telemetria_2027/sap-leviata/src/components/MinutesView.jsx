import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Lock,
  Pencil,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  Trash2,
  Users
} from 'lucide-react';
import { getSetorById } from '../data/estruturaEquipe';
import {
  ataRequerValidacao,
  hasGlobalAccess,
  podePublicarAta,
  podeValidarAtaCapitao,
  podeValidarAtaFinanceiro,
  podeVerRegistro
} from '../lib/permissions';
import { Badge, Button, Card, INPUT_CLASS, LABEL_CLASS, Modal } from './Ui';
import { MemberSelect } from './MemberSelect';
import { MinutesComposer } from './MinutesComposer';
import { cn, formatDateFull, getCurrentLocalIso } from '../lib/cn';

export function MinutesView({
  currentUser,
  membros = [],
  referenceDate,
  visiveis,
  isBusy = false,
  initialSelectedId = null,
  onSelectRecord,
  onPublishMinutes,
  onEditAta,
  onDeleteAta,
  onRejectAta,
  onAddEncaminhamento,
  onGenerateCard,
  onValidateAta,
  onNavigate
}) {
  const [busca, setBusca] = useState('');
  const [selectedId, setSelectedId] = useState(initialSelectedId);
  const [composing, setComposing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [motivoRecusa, setMotivoRecusa] = useState('');
  const [showRecusa, setShowRecusa] = useState(false);
  const [showAddEnc, setShowAddEnc] = useState(false);
  const [modalEdit, setModalEdit] = useState(false);
  const [editForm, setEditForm] = useState({
    titulo: '',
    subsetor: '',
    visibilidade: 'setor',
    pauta: '',
    discussao: '',
    decisoes: ''
  });
  const [encForm, setEncForm] = useState({
    texto: '',
    responsavel: '',
    responsavelId: '',
    prazo: referenceDate || getCurrentLocalIso()
  });

  useEffect(() => {
    setConfirmDelete(false);
    setShowRecusa(false);
    setMotivoRecusa('');
    setShowAddEnc(false);
  }, [selectedId]);

  useEffect(() => {
    if (initialSelectedId) setSelectedId(initialSelectedId);
  }, [initialSelectedId]);

  const q = busca.trim().toLowerCase();
  const atasFiltradas = !q
    ? visiveis.atas
    : visiveis.atas.filter((ata) =>
        [
          ata.codigo,
          ata.titulo,
          ata.subsetor,
          ata.pauta,
          ata.decisoes,
          ata.discussao,
          ...ata.encaminhamentos.map((e) => e.texto)
        ]
          .join(' ')
          .toLowerCase()
          .includes(q)
      );

  const ataAtual =
    atasFiltradas.find((a) => a.id === selectedId) || atasFiltradas[0] || null;

  if (composing && podePublicarAta(currentUser)) {
    return (
      <MinutesComposer
        user={currentUser}
        members={membros}
        meetings={visiveis.eventos}
        referenceDate={referenceDate}
        busy={isBusy}
        onBack={() => setComposing(false)}
        onSubmit={async (payload) => {
          const id = await onPublishMinutes(payload);
          if (!id) return false;
          setBusca('');
          setSelectedId(id);
          onSelectRecord?.(id);
          setComposing(false);
          return true;
        }}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#024ED7]">
            {currentUser.setor}{currentUser.subsetor ? ` › ${currentUser.subsetor}` : ''}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Reuniões e atas
          </h1>
        </div>

        {podePublicarAta(currentUser) ? (
          <Button variant="primary" onClick={() => setComposing(true)}>
            <Plus className="h-4 w-4" />
            Escrever ata
          </Button>
        ) : (
          <Badge tone="neutral">
            <Lock className="h-3 w-3" />
            Publicação restrita ao cargo
          </Badge>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <div className="no-print space-y-3">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              className={cn(INPUT_CLASS, 'pl-9')}
              placeholder="Buscar decisão, pauta ou ata..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            {atasFiltradas.map((ata) => {
              const pendentes = ata.encaminhamentos.filter((e) => !e.atividadeId).length;
              const ativo = ataAtual?.id === ata.id;
              return (
                <button
                  key={ata.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(ata.id);
                    onSelectRecord?.(ata.id);
                  }}
                  className={cn(
                    'w-full rounded-xl border p-3.5 text-left transition-all cursor-pointer',
                    ativo
                      ? 'border-[#024ED7]/40 bg-[#024ED7]/6 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tech text-[10px] font-medium text-[#024ED7]">
                      {ata.codigo}
                    </span>
                    <span className="font-mono-tech text-[10px] text-slate-400">
                      {formatDateFull(ata.data)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-slate-900 leading-snug">
                    {ata.titulo}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {(podeValidarAtaFinanceiro(currentUser) || podeValidarAtaCapitao(currentUser)) && (
                      <Badge tone="sky">
                        {getSetorById(ata.setorId)?.nome || ata.setorId}
                      </Badge>
                    )}
                    {ata.visibilidade === 'subsetor' ? (
                      <Badge tone="violet">
                        <Lock className="h-2.5 w-2.5" />
                        {ata.subsetor}
                      </Badge>
                    ) : (
                      <Badge tone="neutral">
                        <Users className="h-2.5 w-2.5" />
                        Setor
                      </Badge>
                    )}
                    {pendentes > 0 && <Badge tone="orange">{pendentes} sem cartão</Badge>}
                  </div>
                </button>
              );
            })}
            {atasFiltradas.length === 0 && (
              <p className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-400">
                Nenhuma ata visível encontrada.
              </p>
            )}
          </div>
        </div>

        <Card className="lg:col-span-2">
          {!ataAtual ? (
            <div className="py-12 text-center text-sm text-slate-400">
              Nenhuma ata disponível para este perfil.
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <FileText className="h-4 w-4 text-[#024ED7]" />
                    <span className="font-mono-tech text-xs font-medium text-[#024ED7]">
                      {ataAtual.codigo}
                    </span>
                    {(podeValidarAtaFinanceiro(currentUser) || podeValidarAtaCapitao(currentUser)) && (
                      <Badge tone="sky">
                        {getSetorById(ataAtual.setorId)?.nome || ataAtual.setorId}
                      </Badge>
                    )}
                    {ataAtual.visibilidade === 'subsetor' ? (
                      <Badge tone="violet">
                        <Lock className="h-3 w-3" />
                        Exclusiva: {ataAtual.subsetor}
                      </Badge>
                    ) : (
                      <Badge tone="neutral">
                        <Users className="h-3 w-3" />
                        Compartilhada no setor
                      </Badge>
                    )}
                  </div>
                  <h2 className="mt-2 text-xl font-semibold text-slate-900">{ataAtual.titulo}</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Reunião de {formatDateFull(ataAtual.data)} · Ata redigida por {ataAtual.relator}
                  </p>
                  {(ataAtual.horario || ataAtual.localOuLink) && (
                    <p className="mt-1 text-xs text-slate-600">{[ataAtual.horario, ataAtual.localOuLink].filter(Boolean).join(' · ')}</p>
                  )}
                </div>
                <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                  {onEditAta &&
                    (hasGlobalAccess(currentUser) ||
                      (podePublicarAta(currentUser) && ataAtual.setorId === currentUser.setorId)) &&
                    !(ataAtual.validacoes?.financeiro && ataAtual.validacoes?.capitao) && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setEditForm({
                            titulo: ataAtual.titulo || '',
                            subsetor: ataAtual.subsetor || '',
                            visibilidade: ataAtual.visibilidade || 'setor',
                            pauta: ataAtual.pauta || '',
                            discussao: ataAtual.discussao || '',
                            decisoes: ataAtual.decisoes || ''
                          });
                          setModalEdit(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Editar ata
                      </Button>
                    )}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => window.print()}
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Imprimir / PDF
                  </Button>
                </div>
              </div>

              {!!ataAtual.presentes?.length && (
                <div>
                  <h3 className="text-sm font-semibold">Presentes</h3>
                  <p className="mt-1 text-sm text-slate-700">{ataAtual.presentes.join(', ')}</p>
                </div>
              )}
              <div className="space-y-3">
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-xs font-semibold text-slate-500">Pauta</p>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-800 leading-relaxed">
                    {ataAtual.pauta || '—'}
                  </p>
                </div>
                {ataAtual.discussao && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                    <p className="text-xs font-semibold text-slate-500">Anotações da discussão</p>
                    <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">{ataAtual.discussao}</p>
                  </div>
                )}
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-xs font-semibold text-slate-500">Decisões</p>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-800 leading-relaxed">
                    {ataAtual.decisoes || '—'}
                  </p>
                </div>
              </div>

              {ataRequerValidacao(ataAtual) && (() => {
                const fin = ataAtual.validacoes?.financeiro || null;
                const cap = ataAtual.validacoes?.capitao || null;
                const recusa = ataAtual.validacoes?.recusa || null;
                const total = (fin ? 1 : 0) + (cap ? 1 : 0);
                const completa = total === 2;
                const podeRecusar =
                  (podeValidarAtaFinanceiro(currentUser) || podeValidarAtaCapitao(currentUser)) && !completa;
                return (
                  <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                        <ShieldCheck className="h-4 w-4 text-[#024ED7]" />
                        Validação da ata (Financeiro + Capitão)
                      </span>
                      <div className="flex items-center gap-2">
                        {recusa && <Badge tone="orange">Revisão solicitada</Badge>}
                        <Badge tone={completa ? 'emerald' : 'orange'}>
                          {completa ? 'Validada (2/2)' : `Pendente (${total}/2)`}
                        </Badge>
                      </div>
                    </div>

                    {recusa && (
                      <div className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs text-[#C2410C]">
                        <strong>{recusa.por}</strong> ({formatDateFull(recusa.data)}): {recusa.motivo}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 flex items-center justify-between gap-2">
                        <div className="text-xs">
                          <p className="font-semibold text-slate-800">Financeiro</p>
                          <p className="text-[11px] text-slate-500">
                            {fin ? `Validada por ${fin.por} (${formatDateFull(fin.data)})` : 'Aguardando registro'}
                          </p>
                        </div>
                        {!fin && podeValidarAtaFinanceiro(currentUser) && (
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => onValidateAta?.(ataAtual.id, 'financeiro')}
                          >
                            Validar
                          </Button>
                        )}
                      </div>

                      <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 flex items-center justify-between gap-2">
                        <div className="text-xs">
                          <p className="font-semibold text-slate-800">Capitão</p>
                          <p className="text-[11px] text-slate-500">
                            {cap ? `Validada por ${cap.por} (${formatDateFull(cap.data)})` : 'Aguardando registro'}
                          </p>
                        </div>
                        {!cap && podeValidarAtaCapitao(currentUser) && (
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => onValidateAta?.(ataAtual.id, 'capitao')}
                          >
                            Validar
                          </Button>
                        )}
                      </div>
                    </div>

                    {podeRecusar && onRejectAta && (
                      <div className="no-print pt-1">
                        {showRecusa ? (
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              if (!motivoRecusa.trim()) return;
                              const ok = await onRejectAta(ataAtual.id, motivoRecusa);
                              if (!ok) return;
                              setMotivoRecusa('');
                              setShowRecusa(false);
                            }}
                            className="flex flex-col sm:flex-row gap-2"
                          >
                            <input
                              required
                              className={cn(INPUT_CLASS, 'py-1.5 text-xs flex-1')}
                              placeholder="Descreva o ajuste necessário..."
                              value={motivoRecusa}
                              onChange={(e) => setMotivoRecusa(e.target.value)}
                            />
                            <div className="flex gap-1.5">
                              <Button type="submit" variant="accent" size="sm" disabled={isBusy}>
                                Enviar pedido
                              </Button>
                              <Button type="button" variant="ghost" size="sm" onClick={() => setShowRecusa(false)}>
                                Cancelar
                              </Button>
                            </div>
                          </form>
                        ) : (
                          <Button variant="ghost" size="sm" onClick={() => setShowRecusa(true)}>
                            Pedir revisão / recusar
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Encaminhamentos
                  </p>
                  <div className="no-print flex items-center gap-3">
                    {onAddEncaminhamento &&
                      (hasGlobalAccess(currentUser) ||
                        (podePublicarAta(currentUser) && ataAtual.setorId === currentUser.setorId)) && (
                        <button
                          type="button"
                          onClick={() => setShowAddEnc((v) => !v)}
                          className="text-xs font-medium text-[#024ED7] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                          Adicionar encaminhamento
                        </button>
                      )}
                    <button
                      type="button"
                      onClick={() => onNavigate('atividades')}
                      className="text-xs font-medium text-[#024ED7] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      Ver quadro
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                {showAddEnc && onAddEncaminhamento && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!encForm.texto.trim()) return;
                      const ok = await onAddEncaminhamento(ataAtual.id, encForm);
                      if (!ok) return;
                      setEncForm({
                        texto: '',
                        responsavel: '',
                        responsavelId: '',
                        prazo: referenceDate || getCurrentLocalIso()
                      });
                      setShowAddEnc(false);
                    }}
                    className="no-print mb-3 rounded-lg border border-blue-200 bg-blue-50/40 p-3 space-y-2.5"
                  >
                    <input
                      required
                      className={cn(INPUT_CLASS, 'py-1.5 text-xs')}
                      placeholder="Descrição do encaminhamento..."
                      value={encForm.texto}
                      onChange={(e) => setEncForm({ ...encForm, texto: e.target.value })}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className={LABEL_CLASS}>Responsável</label>
                        <MemberSelect
                          members={membros.filter(
                            (m) => m.ativo !== false && m.setorId === ataAtual.setorId
                          )}
                          value={encForm.responsavel}
                          onChange={(nome, m) =>
                            setEncForm((prev) => ({
                              ...prev,
                              responsavel: nome,
                              responsavelId: m?.id || ''
                            }))
                          }
                          placeholder="Membro do setor..."
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Prazo</label>
                        <input
                          type="date"
                          className={cn(INPUT_CLASS, 'py-1.5 text-xs')}
                          value={encForm.prazo}
                          onChange={(e) => setEncForm({ ...encForm, prazo: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="sm" onClick={() => setShowAddEnc(false)}>
                        Cancelar
                      </Button>
                      <Button type="submit" variant="primary" size="sm" disabled={isBusy}>
                        Salvar encaminhamento
                      </Button>
                    </div>
                  </form>
                )}
                <div className="space-y-2.5">
                  {ataAtual.encaminhamentos.map((enc) => {
                    const atividade = enc.atividadeId
                      ? visiveis.atividades.find((a) => a.id === enc.atividadeId)
                      : null;
                    return (
                      <div
                        key={enc.id}
                        className="rounded-lg border border-slate-200 bg-white p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-medium text-slate-900">{enc.texto}</p>
                          <p className="mt-1 text-xs text-slate-500">
                            {enc.responsavel} · {enc.subsetor}
                            {enc.prazo ? ` · prazo ${formatDateFull(enc.prazo)}` : ''}
                          </p>
                        </div>
                        {atividade ? (
                          <Badge tone="emerald">
                            <CheckCircle2 className="h-3 w-3" />
                            {atividade.codigo}
                          </Badge>
                        ) : podeVerRegistro(currentUser, ataAtual) ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            className="no-print shrink-0"
                            onClick={() => onGenerateCard(ataAtual.id, enc.id)}
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Gerar atividade
                          </Button>
                        ) : (
                          <Badge tone="neutral">Acesso de validação</Badge>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {onDeleteAta &&
                (hasGlobalAccess(currentUser) ||
                  (podePublicarAta(currentUser) && ataAtual.setorId === currentUser.setorId)) &&
                !ataAtual.validacoes?.financeiro &&
                !ataAtual.validacoes?.capitao &&
                !(ataAtual.encaminhamentos || []).some((e) => e.atividadeId) && (
                  <div className="no-print flex justify-end border-t border-slate-100 pt-3">
                    {confirmDelete ? (
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={isBusy}
                          className="text-red-600 hover:bg-red-50"
                          onClick={async () => {
                            await onDeleteAta(ataAtual.id);
                            setConfirmDelete(false);
                            setSelectedId(null);
                          }}
                        >
                          Confirmar exclusão da ata
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
                          Cancelar
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:bg-red-50"
                        onClick={() => setConfirmDelete(true)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Excluir ata
                      </Button>
                    )}
                  </div>
                )}
            </div>
          )}
        </Card>
      </div>

      <Modal
        open={modalEdit && Boolean(ataAtual)}
        onClose={() => setModalEdit(false)}
        title="Editar ata"
        subtitle={ataAtual ? `${ataAtual.codigo} — ${ataAtual.titulo}` : ''}
      >
        {ataAtual && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editForm.titulo.trim()) return;
              const ok = await onEditAta?.(ataAtual.id, editForm);
              if (ok) setModalEdit(false);
            }}
            className="space-y-4"
          >
            <div>
              <label className={LABEL_CLASS}>Título</label>
              <input
                required
                className={INPUT_CLASS}
                value={editForm.titulo}
                onChange={(e) => setEditForm({ ...editForm, titulo: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS}>Subsetor</label>
                <select
                  className={INPUT_CLASS}
                  value={editForm.subsetor}
                  onChange={(e) => setEditForm({ ...editForm, subsetor: e.target.value })}
                >
                  {(getSetorById(ataAtual.setorId)?.subsetores || [ataAtual.subsetor]).map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>Visibilidade</label>
                <select
                  className={INPUT_CLASS}
                  value={editForm.visibilidade}
                  onChange={(e) => setEditForm({ ...editForm, visibilidade: e.target.value })}
                >
                  <option value="setor">Compartilhada no setor</option>
                  <option value="subsetor">Exclusiva do subsetor</option>
                </select>
              </div>
            </div>
            <div>
              <label className={LABEL_CLASS}>Pauta</label>
              <textarea
                rows={2}
                className={INPUT_CLASS}
                value={editForm.pauta}
                onChange={(e) => setEditForm({ ...editForm, pauta: e.target.value })}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Anotações da discussão</label>
              <textarea
                rows={2}
                className={INPUT_CLASS}
                value={editForm.discussao}
                onChange={(e) => setEditForm({ ...editForm, discussao: e.target.value })}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Decisões</label>
              <textarea
                rows={2}
                className={INPUT_CLASS}
                value={editForm.decisoes}
                onChange={(e) => setEditForm({ ...editForm, decisoes: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setModalEdit(false)}>
                Cancelar
              </Button>
              <Button type="submit" variant="primary" disabled={isBusy}>
                Salvar alterações
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
