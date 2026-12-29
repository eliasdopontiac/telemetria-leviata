import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Lock,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  Users
} from 'lucide-react';
import { getSetorById } from '../data/mockData';
import {
  podePublicarAta,
  podeValidarAtaCapitao,
  podeValidarAtaFinanceiro
} from '../lib/permissions';
import { Badge, Button, Card, INPUT_CLASS, LABEL_CLASS, Modal } from './Ui';
import { cn, formatDateFull } from '../lib/cn';

export function MinutesView({
  currentUser,
  visiveis,
  isBusy = false,
  initialSelectedId = null,
  onSelectRecord,
  onPublishMinutes,
  onGenerateCard,
  onValidateAta,
  onNavigate
}) {
  const [busca, setBusca] = useState('');
  const [selectedId, setSelectedId] = useState(initialSelectedId);
  const [modalNova, setModalNova] = useState(false);

  useEffect(() => {
    if (initialSelectedId) setSelectedId(initialSelectedId);
  }, [initialSelectedId]);

  const setorInfo = getSetorById(currentUser.setorId) || { subsetores: [currentUser.subsetor] };

  const [form, setForm] = useState({
    titulo: '',
    subsetor: currentUser.subsetor,
    visibilidade: 'setor',
    presentes: currentUser.nome,
    pauta: '',
    decisoes: '',
    encaminhamentoTexto: '',
    encaminhamentoPrazo: '2027-01-26'
  });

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
          ...ata.encaminhamentos.map((e) => e.texto)
        ]
          .join(' ')
          .toLowerCase()
          .includes(q)
      );

  const ataAtual =
    atasFiltradas.find((a) => a.id === selectedId) || atasFiltradas[0] || null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.titulo.trim()) return;
    const encaminhamentos = form.encaminhamentoTexto.trim()
      ? [
          {
            texto: form.encaminhamentoTexto.trim(),
            responsavel: currentUser.nome,
            prazo: form.encaminhamentoPrazo,
            subsetor: form.subsetor
          }
        ]
      : [];
    const createdId = await onPublishMinutes({
      titulo: form.titulo,
      subsetor: form.subsetor,
      visibilidade: form.visibilidade,
      presentes: form.presentes,
      pauta: form.pauta,
      decisoes: form.decisoes,
      encaminhamentos
    });
    if (createdId) {
      setSelectedId(createdId);
      onSelectRecord?.(createdId);
    }
    setForm({
      titulo: '',
      subsetor: currentUser.subsetor,
      visibilidade: 'setor',
      presentes: currentUser.nome,
      pauta: '',
      decisoes: '',
      encaminhamentoTexto: '',
      encaminhamentoPrazo: '2027-01-26'
    });
    setModalNova(false);
  }

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#024ED7]">
            {currentUser.setor} › {currentUser.subsetor}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Reuniões e atas
          </h1>
        </div>

        {podePublicarAta(currentUser) ? (
          <Button variant="primary" onClick={() => setModalNova(true)}>
            <Plus className="h-4 w-4" />
            Publicar ata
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
                    Registrada em {formatDateFull(ataAtual.data)} por {ataAtual.relator}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  className="no-print"
                  onClick={() => window.print()}
                >
                  <Printer className="h-3.5 w-3.5" />
                  Imprimir / PDF
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-xs font-semibold text-slate-500">Pauta</p>
                  <p className="mt-1.5 text-sm text-slate-800 leading-relaxed">
                    {ataAtual.pauta || '—'}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-xs font-semibold text-slate-500">Decisões</p>
                  <p className="mt-1.5 text-sm text-slate-800 leading-relaxed">
                    {ataAtual.decisoes || '—'}
                  </p>
                </div>
              </div>

              {/* Dupla validação obrigatória: Financeiro + Capitão */}
              {(() => {
                const fin = ataAtual.validacoes?.financeiro || null;
                const cap = ataAtual.validacoes?.capitao || null;
                const total = (fin ? 1 : 0) + (cap ? 1 : 0);
                const completa = total === 2;
                return (
                  <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                        <ShieldCheck className="h-4 w-4 text-[#024ED7]" />
                        Validação da ata (Financeiro + Capitão)
                      </span>
                      <Badge tone={completa ? 'emerald' : 'orange'}>
                        {completa ? 'Validada (2/2)' : `Pendente (${total}/2)`}
                      </Badge>
                    </div>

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
                  </div>
                );
              })()}

              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Encaminhamentos
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('atividades')}
                    className="no-print text-xs font-medium text-[#024ED7] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    Ver quadro
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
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
                        ) : (
                          <Button
                            variant="secondary"
                            size="sm"
                            className="no-print shrink-0"
                            onClick={() => onGenerateCard(ataAtual.id, enc.id)}
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Gerar atividade
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>

      <Modal
        open={modalNova}
        onClose={() => setModalNova(false)}
        title="Publicar ata de reunião"
        subtitle={`Publicada por ${currentUser.nome} (${currentUser.setor} › ${currentUser.subsetor}).`}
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
              <label className={LABEL_CLASS}>Subsetor</label>
              <select
                className={INPUT_CLASS}
                value={form.subsetor}
                onChange={(e) => setForm({ ...form, subsetor: e.target.value })}
              >
                {setorInfo.subsetores.map((s) => (
                  <option key={s} value={s}>{s}</option>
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
              value={form.pauta}
              onChange={(e) => setForm({ ...form, pauta: e.target.value })}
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
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
            <p className="text-xs font-semibold text-slate-700">Encaminhamento (opcional)</p>
            <input
              className={INPUT_CLASS}
              placeholder="Ex.: Enviar roteiro revisado"
              value={form.encaminhamentoTexto}
              onChange={(e) => setForm({ ...form, encaminhamentoTexto: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setModalNova(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary">
              Publicar ata
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
