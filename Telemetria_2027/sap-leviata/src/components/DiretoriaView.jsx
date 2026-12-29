import React, { useMemo, useState } from 'react';
import { Briefcase, Calendar, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Card, INPUT_CLASS, LABEL_CLASS, Modal } from './Ui';
import { MemberSelect } from './MemberSelect';
import { addDaysIso, formatDateFull, getCurrentLocalIso } from '../lib/cn';

const ENC_META = {
  concluida: { label: 'Concluída', tone: 'emerald' },
  em_andamento: { label: 'Em andamento', tone: 'royal' },
  pendente: { label: 'Pendente', tone: 'orange' }
};

export function DiretoriaView({
  currentUser,
  membros = [],
  refDate = null,
  diretoria,
  isBusy = false,
  onCreatePauta,
  onEditPauta,
  onDeletePauta,
  onAddEncaminhamento,
  onRemoveEncaminhamento,
  onUpdateEncStatus
}) {
  const defaultPrazo = addDaysIso(refDate || getCurrentLocalIso(), 7);
  const membrosAtivos = useMemo(() => membros.filter((m) => m.ativo !== false), [membros]);
  const [modalNova, setModalNova] = useState(false);
  const [modalEdit, setModalEdit] = useState(null);
  const [editForm, setEditForm] = useState({ titulo: '', resumo: '', decisoes: '' });
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [addingEncPautaId, setAddingEncPautaId] = useState(null);
  const [encDraft, setEncDraft] = useState({ texto: '', responsavelNome: '', responsavel: '', prazo: defaultPrazo });
  const [form, setForm] = useState({
    titulo: '',
    resumo: '',
    decisoes: '',
    encaminhamentoTexto: '',
    encaminhamentoResponsavelNome: '',
    encaminhamentoResponsavel: '',
    encaminhamentoPrazo: defaultPrazo
  });

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.titulo.trim()) return;
    const ok = await onCreatePauta?.(form);
    if (!ok) return;
    setForm({
      titulo: '',
      resumo: '',
      decisoes: '',
      encaminhamentoTexto: '',
      encaminhamentoResponsavelNome: '',
      encaminhamentoResponsavel: '',
      encaminhamentoPrazo: defaultPrazo
    });
    setModalNova(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#024ED7]">
            <Briefcase className="h-3.5 w-3.5" />
            <span>Área compartilhada · Gerentes e Líderes</span>
          </div>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Diretoria
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            <strong>{currentUser.cargo}</strong> · {currentUser.setor}{currentUser.subsetor ? ` · ${currentUser.subsetor}` : ''}
          </p>
        </div>

        <Button variant="primary" onClick={() => setModalNova(true)}>
          <Plus className="h-4 w-4" />
          Nova pauta
        </Button>
      </div>

      <div className="space-y-4">
        {diretoria.pautas.map((pauta) => (
          <Card key={pauta.id} className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 border-b border-slate-100 pb-3.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono-tech text-xs font-medium text-[#024ED7]">
                    {pauta.codigo}
                  </span>
                  <Badge tone="neutral">
                    <Calendar className="h-3 w-3" />
                    {formatDateFull(pauta.data)}
                  </Badge>
                </div>
                <h2 className="mt-1.5 text-lg font-semibold text-slate-900">{pauta.titulo}</h2>
                <p className="mt-0.5 text-xs text-slate-500">Relator(a): {pauta.autor}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {onEditPauta && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-slate-500 hover:text-[#024ED7]"
                    onClick={() => {
                      setEditForm({
                        titulo: pauta.titulo || '',
                        resumo: pauta.resumo || '',
                        decisoes: pauta.decisoes || ''
                      });
                      setModalEdit(pauta);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </Button>
                )}
                {onDeletePauta && (
                  confirmDeleteId === pauta.id ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={isBusy}
                        className="text-red-600 hover:bg-red-50"
                        onClick={() => {
                          onDeletePauta(pauta.id);
                          setConfirmDeleteId(null);
                        }}
                      >
                        Confirmar exclusão
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setConfirmDeleteId(null)}>
                        Cancelar
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0"
                      onClick={() => setConfirmDeleteId(pauta.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Excluir
                    </Button>
                  )
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-xs font-semibold text-slate-500">Pauta</p>
                <p className="mt-1 text-sm text-slate-800 leading-relaxed">{pauta.resumo}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-xs font-semibold text-slate-500">Decisões</p>
                <p className="mt-1 text-sm text-slate-800 leading-relaxed">{pauta.decisoes}</p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Encaminhamentos da Diretoria
                </p>
                {onAddEncaminhamento && (
                  <button
                    type="button"
                    onClick={() => {
                      setAddingEncPautaId(addingEncPautaId === pauta.id ? null : pauta.id);
                      setEncDraft({ texto: '', responsavelNome: '', responsavel: '', prazo: defaultPrazo });
                    }}
                    className="text-xs font-medium text-[#024ED7] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                    Adicionar encaminhamento
                  </button>
                )}
              </div>
              {addingEncPautaId === pauta.id && onAddEncaminhamento && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!encDraft.texto.trim()) return;
                    const ok = await onAddEncaminhamento(pauta.id, encDraft);
                    if (ok) setAddingEncPautaId(null);
                  }}
                  className="rounded-lg border border-blue-200 bg-blue-50/40 p-3 space-y-2.5"
                >
                  <input
                    required
                    className={`${INPUT_CLASS} py-1.5 text-xs`}
                    placeholder="Descrição do encaminhamento..."
                    value={encDraft.texto}
                    onChange={(e) => setEncDraft({ ...encDraft, texto: e.target.value })}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <MemberSelect
                      members={membrosAtivos}
                      value={encDraft.responsavelNome}
                      onChange={(nome, m) =>
                        setEncDraft({
                          ...encDraft,
                          responsavelNome: nome,
                          responsavel: m ? `${nome} (${m.setor})` : nome
                        })
                      }
                      placeholder="Responsável..."
                    />
                    <input
                      type="date"
                      className={`${INPUT_CLASS} py-1.5 text-xs`}
                      value={encDraft.prazo}
                      onChange={(e) => setEncDraft({ ...encDraft, prazo: e.target.value })}
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setAddingEncPautaId(null)}>
                      Cancelar
                    </Button>
                    <Button type="submit" variant="primary" size="sm" disabled={isBusy}>
                      Salvar
                    </Button>
                  </div>
                </form>
              )}
              {pauta.encaminhamentos.map((enc) => {
                const meta = ENC_META[enc.status] || ENC_META.pendente;
                return (
                  <div
                    key={enc.id}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-lg border border-slate-200 bg-white p-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900">{enc.texto}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {enc.responsavel} · prazo {formatDateFull(enc.prazo)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                      <select
                        aria-label={`Status de ${enc.texto}`}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700"
                        value={enc.status}
                        onChange={(e) => onUpdateEncStatus?.(pauta.id, enc.id, e.target.value)}
                      >
                        <option value="pendente">Pendente</option>
                        <option value="em_andamento">Em andamento</option>
                        <option value="concluida">Concluída</option>
                      </select>
                      {onRemoveEncaminhamento && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onRemoveEncaminhamento(pauta.id, enc.id)}
                          aria-label={`Excluir encaminhamento ${enc.texto}`}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        ))}
      </div>

      <Modal
        open={modalNova}
        onClose={() => setModalNova(false)}
        title="Nova pauta da Diretoria"
        subtitle={`Compartilhada entre Gerentes e Líderes · registrada por ${currentUser.nome}.`}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Título</label>
            <input
              required
              className={INPUT_CLASS}
              placeholder="Ex.: Definição de janela de testes de fevereiro"
              value={form.titulo}
              onChange={(e) => setForm({ ...form, titulo: e.target.value })}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Resumo da pauta</label>
            <textarea
              rows={2}
              className={INPUT_CLASS}
              value={form.resumo}
              onChange={(e) => setForm({ ...form, resumo: e.target.value })}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Decisões</label>
            <textarea
              rows={2}
              className={INPUT_CLASS}
              value={form.decisoes}
              onChange={(e) => setForm({ ...form, decisoes: e.target.value })}
            />
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2.5">
            <p className="text-xs font-semibold text-slate-700">Encaminhamento inicial (opcional)</p>
            <input
              className={INPUT_CLASS}
              placeholder="Descrição do encaminhamento"
              value={form.encaminhamentoTexto}
              onChange={(e) => setForm({ ...form, encaminhamentoTexto: e.target.value })}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <MemberSelect
                members={membrosAtivos}
                value={form.encaminhamentoResponsavelNome}
                onChange={(nome, m) =>
                  setForm({
                    ...form,
                    encaminhamentoResponsavelNome: nome,
                    encaminhamentoResponsavel: m ? `${nome} (${m.setor})` : nome
                  })
                }
                placeholder="Responsável..."
              />
              <input
                type="date"
                className={INPUT_CLASS}
                value={form.encaminhamentoPrazo}
                onChange={(e) => setForm({ ...form, encaminhamentoPrazo: e.target.value })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setModalNova(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={isBusy}>
              Publicar pauta
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(modalEdit)}
        onClose={() => setModalEdit(null)}
        title="Editar pauta da Diretoria"
        subtitle={modalEdit ? modalEdit.codigo : ''}
      >
        {modalEdit && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editForm.titulo.trim()) return;
              const ok = await onEditPauta?.(modalEdit.id, editForm);
              if (ok) setModalEdit(null);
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
            <div>
              <label className={LABEL_CLASS}>Resumo da pauta</label>
              <textarea
                rows={2}
                className={INPUT_CLASS}
                value={editForm.resumo}
                onChange={(e) => setEditForm({ ...editForm, resumo: e.target.value })}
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
              <Button variant="ghost" onClick={() => setModalEdit(null)}>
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
