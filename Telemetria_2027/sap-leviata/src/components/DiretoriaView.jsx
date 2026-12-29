import React, { useState } from 'react';
import { Briefcase, Calendar, Plus } from 'lucide-react';
import { Badge, Button, Card, INPUT_CLASS, LABEL_CLASS, Modal } from './Ui';
import { formatDateFull } from '../lib/cn';

const ENC_META = {
  concluida: { label: 'Concluída', tone: 'emerald' },
  em_andamento: { label: 'Em andamento', tone: 'royal' },
  pendente: { label: 'Pendente', tone: 'orange' }
};

export function DiretoriaView({
  currentUser,
  diretoria,
  isBusy = false,
  onCreatePauta,
  onUpdateEncStatus
}) {
  const [modalNova, setModalNova] = useState(false);
  const [form, setForm] = useState({
    titulo: '',
    resumo: '',
    decisoes: '',
    encaminhamentoTexto: '',
    encaminhamentoResponsavel: '',
    encaminhamentoPrazo: '2027-01-25'
  });

  function handleSubmit(e) {
    e.preventDefault();
    if (!form.titulo.trim()) return;
    onCreatePauta?.(form);
    setForm({
      titulo: '',
      resumo: '',
      decisoes: '',
      encaminhamentoTexto: '',
      encaminhamentoResponsavel: '',
      encaminhamentoPrazo: '2027-01-25'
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
            <strong>{currentUser.cargo}</strong> · {currentUser.setor} · {currentUser.subsetor}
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
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Encaminhamentos da Diretoria
              </p>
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
              <input
                className={INPUT_CLASS}
                placeholder="Responsável (nome e setor)"
                value={form.encaminhamentoResponsavel}
                onChange={(e) => setForm({ ...form, encaminhamentoResponsavel: e.target.value })}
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
    </div>
  );
}
