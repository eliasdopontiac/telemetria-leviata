import React, { useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Lock,
  PackageCheck,
  Paperclip,
  Plus,
  ShieldCheck,
  Users,
  Zap
} from 'lucide-react';
import { LIMITE_COMPRA_RAPIDA } from '../data/mockData';
import { podeAprovarCompra, podeRegistrarRecebimento } from '../lib/permissions';
import { Badge, Button, Card, INPUT_CLASS, LABEL_CLASS, Modal } from './Ui';
import { cn, formatCurrency, formatDateShort } from '../lib/cn';

const STATUS_META = {
  em_compra: { label: 'Em compra', tone: 'sky' },
  aguardando_aprovacao: { label: 'Aguardando aprovação', tone: 'orange' },
  aprovada: { label: 'Aprovada', tone: 'royal' },
  parcial: { label: 'Entrega parcial', tone: 'orange' },
  entregue: { label: 'Entregue', tone: 'emerald' }
};

export function PurchasesView({
  currentUser,
  visiveis,
  isBusy = false,
  onRegisterQuick,
  onRegisterFormal,
  onApprove,
  onReceive
}) {
  const [filtroModalidade, setFiltroModalidade] = useState('todas');
  const [modalRapida, setModalRapida] = useState(false);
  const [modalFormal, setModalFormal] = useState(false);
  const [modalReceber, setModalReceber] = useState(null);

  const [quickForm, setQuickForm] = useState({
    item: '',
    valorTotal: '',
    quantidadeTotal: 1,
    visibilidade: 'setor',
    atividadeId: '',
    ataId: '',
    comprovante: '',
    jaRecebido: true
  });

  const [formalForm, setFormalForm] = useState({
    item: '',
    quantidadeTotal: 1,
    valorTotal: '',
    fornecedor: '',
    fornecedorAlt: '',
    valorAlt: '',
    visibilidade: 'setor',
    atividadeId: '',
    ataId: '',
    comprovante: ''
  });

  const [receiveForm, setReceiveForm] = useState({
    quantidade: 1,
    observacao: ''
  });

  const compras = visiveis.compras.filter((c) =>
    filtroModalidade === 'todas' ? true : c.modalidade === filtroModalidade
  );

  function submitQuick(e) {
    e.preventDefault();
    if (!quickForm.item.trim() || !quickForm.valorTotal) return;
    onRegisterQuick(quickForm);
    setQuickForm({
      item: '',
      valorTotal: '',
      quantidadeTotal: 1,
      visibilidade: 'setor',
      atividadeId: '',
      ataId: '',
      comprovante: '',
      jaRecebido: true
    });
    setModalRapida(false);
  }

  function submitFormal(e) {
    e.preventDefault();
    if (!formalForm.item.trim() || !formalForm.valorTotal) return;
    onRegisterFormal(formalForm);
    setFormalForm({
      item: '',
      quantidadeTotal: 1,
      valorTotal: '',
      fornecedor: '',
      fornecedorAlt: '',
      valorAlt: '',
      visibilidade: 'setor',
      atividadeId: '',
      ataId: '',
      comprovante: ''
    });
    setModalFormal(false);
  }

  function openReceiveModal(cmp) {
    const restante = Math.max(1, cmp.quantidadeTotal - cmp.quantidadeRecebida);
    setReceiveForm({ quantidade: restante, observacao: '' });
    setModalReceber(cmp);
  }

  function submitReceive(e) {
    e.preventDefault();
    if (!modalReceber) return;
    onReceive(modalReceber.id, receiveForm);
    setModalReceber(null);
  }

  const valorAcimaLimite = Number(quickForm.valorTotal) > LIMITE_COMPRA_RAPIDA;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#024ED7]">
            {currentUser.setor} › {currentUser.subsetor}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Compras
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Registro rápido em 1 tela para até{' '}
            <span className="font-mono-tech text-slate-800 font-medium">
              {formatCurrency(LIMITE_COMPRA_RAPIDA)}
            </span>{' '}
            ou solicitação formal com cotações, aprovação e entregas parciais.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => setModalFormal(true)}>
            <ShieldCheck className="h-4 w-4" />
            Solicitação formal
          </Button>
          <Button variant="accent" onClick={() => setModalRapida(true)}>
            <Zap className="h-4 w-4" />
            Registrar compra rápida
          </Button>
        </div>
      </div>

      {/* Filtro */}
      <div className="flex gap-2">
        {[
          { id: 'todas', label: 'Todas' },
          { id: 'rapida', label: 'Registro rápido' },
          { id: 'formal', label: 'Fluxo formal' }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFiltroModalidade(tab.id)}
            className={cn(
              'rounded-full border px-3 py-1 text-xs font-medium cursor-pointer transition-colors',
              filtroModalidade === tab.id
                ? 'border-[#024ED7]/30 bg-[#024ED7]/10 text-[#024ED7]'
                : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {compras.length === 0 && (
          <Card className="py-10 text-center text-sm text-slate-400">
            Nenhuma compra visível para o seu setor/subsetor.
          </Card>
        )}

        {compras.map((cmp) => {
          const meta = STATUS_META[cmp.status] || STATUS_META.em_compra;
          const pct = Math.min(
            100,
            Math.round((cmp.quantidadeRecebida / Math.max(1, cmp.quantidadeTotal)) * 100)
          );
          const atividade = cmp.atividadeId
            ? visiveis.atividades.find((a) => a.id === cmp.atividadeId)
            : null;
          const podeReceber =
            cmp.status !== 'aguardando_aprovacao' &&
            cmp.quantidadeRecebida < cmp.quantidadeTotal &&
            podeRegistrarRecebimento(currentUser, cmp);
          const podeAprovar =
            cmp.status === 'aguardando_aprovacao' && podeAprovarCompra(currentUser, cmp);

          return (
            <Card key={cmp.id} className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={cmp.modalidade === 'rapida' ? 'sky' : 'royal'}>
                      {cmp.modalidade === 'rapida' ? 'Rápida' : 'Formal'}
                    </Badge>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                    {cmp.visibilidade === 'subsetor' ? (
                      <Badge tone="violet">
                        <Lock className="h-2.5 w-2.5" />
                        {cmp.subsetor}
                      </Badge>
                    ) : (
                      <Badge tone="neutral">
                        <Users className="h-2.5 w-2.5" />
                        Setor
                      </Badge>
                    )}
                    {cmp.ordem && (
                      <span className="font-mono-tech text-xs font-medium text-[#024ED7]">
                        {cmp.ordem}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">{cmp.item}</h3>
                  <p className="text-xs text-slate-500">
                    Responsável: {cmp.responsavel} · {formatDateShort(cmp.dataRegistro)}
                    {cmp.aprovadoPor ? ` · Aprovado por ${cmp.aprovadoPor}` : ''}
                    {atividade ? ` · Vinculada a: ${atividade.titulo}` : ''}
                  </p>
                  {(cmp.ataId || cmp.comprovante) && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {cmp.ataId && (
                        <Badge tone="sky">
                          <FileText className="h-3 w-3" />
                          {visiveis.atas.find((a) => a.id === cmp.ataId)?.codigo || 'Ata vinculada'}
                        </Badge>
                      )}
                      {cmp.comprovante && (
                        <Badge tone="neutral">
                          <Paperclip className="h-3 w-3" />
                          {cmp.comprovante}
                        </Badge>
                      )}
                    </div>
                  )}
                </div>

                <div className="sm:text-right shrink-0">
                  <p className="font-mono-tech text-lg font-semibold text-slate-900">
                    {formatCurrency(cmp.valorTotal)}
                  </p>
                  <p className="font-mono-tech text-[11px] text-slate-500">
                    Recebido: {cmp.quantidadeRecebida}/{cmp.quantidadeTotal}
                  </p>
                </div>
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-300',
                    pct === 100 ? 'bg-emerald-500' : 'bg-[#FF6705]'
                  )}
                  style={{ width: `${pct}%` }}
                />
              </div>

              {(cmp.cotacoes.length > 0 || cmp.entregas.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  {cmp.cotacoes.length > 0 && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-1.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Cotações
                      </p>
                      {cmp.cotacoes.map((cot, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs">
                          <span className={cot.selecionada ? 'text-slate-900 font-medium' : 'text-slate-500'}>
                            {cot.fornecedor} {cot.selecionada ? '· escolhida' : ''}
                          </span>
                          <span className="font-mono-tech text-slate-700">
                            {formatCurrency(cot.valor)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {cmp.entregas.length > 0 && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-1.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Entregas registradas
                      </p>
                      {cmp.entregas.map((ent, idx) => (
                        <div key={idx} className="text-xs text-slate-600">
                          <span className="font-mono-tech font-semibold text-slate-900">
                            +{ent.quantidade}
                          </span>{' '}
                          em <span className="font-mono-tech">{formatDateShort(ent.data)}</span> por{' '}
                          {ent.recebidoPor}
                          {ent.observacao ? ` — ${ent.observacao}` : ''}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                {cmp.status === 'aguardando_aprovacao' && !podeAprovar && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 mr-auto">
                    <Lock className="h-3.5 w-3.5" />
                    Aguardando conta com permissão de aprovação neste setor.
                  </span>
                )}
                {podeAprovar && (
                  <Button variant="primary" size="sm" disabled={isBusy} onClick={() => onApprove(cmp.id)}>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Aprovar e emitir ordem
                  </Button>
                )}
                {podeReceber && (
                  <Button variant="secondary" size="sm" onClick={() => openReceiveModal(cmp)}>
                    <PackageCheck className="h-3.5 w-3.5" />
                    Registrar recebimento
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Modal: Registro rápido */}
      <Modal
        open={modalRapida}
        onClose={() => setModalRapida(false)}
        title="Registrar compra rápida"
        subtitle={`Registrada por ${currentUser.nome} (${currentUser.setor} › ${currentUser.subsetor}).`}
      >
        <form onSubmit={submitQuick} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>O que foi comprado?</label>
            <input
              required
              className={INPUT_CLASS}
              placeholder="Ex.: Fita isolante autofusão"
              value={quickForm.item}
              onChange={(e) => setQuickForm({ ...quickForm, item: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Valor total (R$)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                className={INPUT_CLASS}
                value={quickForm.valorTotal}
                onChange={(e) => setQuickForm({ ...quickForm, valorTotal: e.target.value })}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Quantidade</label>
              <input
                type="number"
                min="1"
                required
                className={INPUT_CLASS}
                value={quickForm.quantidadeTotal}
                onChange={(e) => setQuickForm({ ...quickForm, quantidadeTotal: e.target.value })}
              />
            </div>
          </div>
          {valorAcimaLimite && (
            <div className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs text-[#C2410C]">
              Acima do limite de {formatCurrency(LIMITE_COMPRA_RAPIDA)}. Considere o{' '}
              <strong>Fluxo formal</strong> se exigir aprovação prévia.
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Visibilidade</label>
              <select
                className={INPUT_CLASS}
                value={quickForm.visibilidade}
                onChange={(e) => setQuickForm({ ...quickForm, visibilidade: e.target.value })}
              >
                <option value="setor">Compartilhada no setor</option>
                <option value="subsetor">Exclusiva do subsetor</option>
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Atividade (opcional)</label>
              <select
                className={INPUT_CLASS}
                value={quickForm.atividadeId}
                onChange={(e) => setQuickForm({ ...quickForm, atividadeId: e.target.value })}
              >
                <option value="">Sem vínculo</option>
                {visiveis.atividades.map((at) => (
                  <option key={at.id} value={at.id}>
                    {at.codigo} — {at.titulo}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Ata de compra (opcional)</label>
              <select
                className={INPUT_CLASS}
                value={quickForm.ataId}
                onChange={(e) => setQuickForm({ ...quickForm, ataId: e.target.value })}
              >
                <option value="">Sem vínculo</option>
                {visiveis.atas.map((ata) => (
                  <option key={ata.id} value={ata.id}>
                    {ata.codigo} — {ata.titulo}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Comprovante (link ou arquivo)</label>
              <input
                className={INPUT_CLASS}
                placeholder="Ex.: cupom-fita.pdf ou link Drive"
                value={quickForm.comprovante}
                onChange={(e) => setQuickForm({ ...quickForm, comprovante: e.target.value })}
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={quickForm.jaRecebido}
              onChange={(e) => setQuickForm({ ...quickForm, jaRecebido: e.target.checked })}
              className="accent-[#024ED7]"
            />
            Item já está em mãos (dar baixa automática)
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setModalRapida(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="accent" disabled={isBusy}>
              <Plus className="h-4 w-4" />
              Salvar registro
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Solicitação formal */}
      <Modal
        open={modalFormal}
        onClose={() => setModalFormal(false)}
        title="Solicitação formal de compra"
        subtitle="Sujeita à aprovação de uma conta autorizada no mesmo setor."
      >
        <form onSubmit={submitFormal} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Material / item</label>
            <input
              required
              className={INPUT_CLASS}
              value={formalForm.item}
              onChange={(e) => setFormalForm({ ...formalForm, item: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Quantidade total</label>
              <input
                type="number"
                min="1"
                required
                className={INPUT_CLASS}
                value={formalForm.quantidadeTotal}
                onChange={(e) => setFormalForm({ ...formalForm, quantidadeTotal: e.target.value })}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Melhor cotação (R$)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                className={INPUT_CLASS}
                value={formalForm.valorTotal}
                onChange={(e) => setFormalForm({ ...formalForm, valorTotal: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Fornecedor principal</label>
              <input
                className={INPUT_CLASS}
                value={formalForm.fornecedor}
                onChange={(e) => setFormalForm({ ...formalForm, fornecedor: e.target.value })}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Visibilidade</label>
              <select
                className={INPUT_CLASS}
                value={formalForm.visibilidade}
                onChange={(e) => setFormalForm({ ...formalForm, visibilidade: e.target.value })}
              >
                <option value="setor">Compartilhada no setor</option>
                <option value="subsetor">Exclusiva do subsetor</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Ata de compra (opcional)</label>
              <select
                className={INPUT_CLASS}
                value={formalForm.ataId}
                onChange={(e) => setFormalForm({ ...formalForm, ataId: e.target.value })}
              >
                <option value="">Sem vínculo</option>
                {visiveis.atas.map((ata) => (
                  <option key={ata.id} value={ata.id}>
                    {ata.codigo} — {ata.titulo}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Comprovante / cotação</label>
              <input
                className={INPUT_CLASS}
                placeholder="Ex.: cotacoes-kit.pdf ou link"
                value={formalForm.comprovante}
                onChange={(e) => setFormalForm({ ...formalForm, comprovante: e.target.value })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setModalFormal(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={isBusy}>
              Enviar para aprovação
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Registrar entrega */}
      <Modal
        open={Boolean(modalReceber)}
        onClose={() => setModalReceber(null)}
        title="Registrar recebimento"
        subtitle={
          modalReceber
            ? `${modalReceber.item} · pendentes: ${
                modalReceber.quantidadeTotal - modalReceber.quantidadeRecebida
              } de ${modalReceber.quantidadeTotal}`
            : ''
        }
      >
        {modalReceber && (
          <form onSubmit={submitReceive} className="space-y-4">
            <div>
              <label className={LABEL_CLASS}>Quantidade recebida agora</label>
              <input
                type="number"
                min="1"
                max={modalReceber.quantidadeTotal - modalReceber.quantidadeRecebida}
                required
                className={INPUT_CLASS}
                value={receiveForm.quantidade}
                onChange={(e) => setReceiveForm({ ...receiveForm, quantidade: e.target.value })}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Observação</label>
              <input
                className={INPUT_CLASS}
                placeholder="Ex.: Restante conferido e guardado"
                value={receiveForm.observacao}
                onChange={(e) => setReceiveForm({ ...receiveForm, observacao: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setModalReceber(null)}>
                Cancelar
              </Button>
              <Button type="submit" variant="primary">
                Confirmar entrega
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
