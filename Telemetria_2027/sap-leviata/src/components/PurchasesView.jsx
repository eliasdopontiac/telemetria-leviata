import React, { useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Lock,
  PackageCheck,
  Paperclip,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  XCircle
} from 'lucide-react';
import { SETORES_OFICIAIS } from '../data/estruturaEquipe';
import { isCapitao, isGestaoSetor, podeAprovarCompra, podeRegistrarRecebimento } from '../lib/permissions';
import { Badge, Button, Card, INPUT_CLASS, LABEL_CLASS, Modal } from './Ui';
import { cn, formatCurrency, formatDateShort } from '../lib/cn';

const STATUS_META = {
  em_compra: { label: 'Em compra', tone: 'sky' },
  aguardando_aprovacao: { label: 'Aguardando aprovação', tone: 'orange' },
  aprovada: { label: 'Aprovada', tone: 'royal' },
  parcial: { label: 'Entrega parcial', tone: 'orange' },
  entregue: { label: 'Entregue', tone: 'emerald' },
  recusada: { label: 'Recusada', tone: 'orange' }
};

export function PurchasesView({
  currentUser,
  visiveis,
  isBusy = false,
  onRegisterFormal,
  onEdit,
  onApprove,
  onReject,
  onDelete,
  onReceive
}) {
  const ehCapitao = isCapitao(currentUser);
  const [filtroModalidade, setFiltroModalidade] = useState('todas');
  const [filtroStatus, setFiltroStatus] = useState('todos');
  const [busca, setBusca] = useState('');
  const [modalFormal, setModalFormal] = useState(false);
  const [modalEditar, setModalEditar] = useState(null);
  const [modalReceber, setModalReceber] = useState(null);
  const [modalRecusar, setModalRecusar] = useState(null);
  const [motivoRecusa, setMotivoRecusa] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const [formalForm, setFormalForm] = useState({
    item: '',
    quantidadeTotal: 1,
    valorTotal: '',
    setorId: ehCapitao ? 'eletrica' : currentUser.setorId,
    fornecedor: '',
    fornecedorAlt: '',
    valorAlt: '',
    visibilidade: 'setor',
    atividadeId: '',
    ataId: '',
    comprovante: ''
  });

  const [editForm, setEditForm] = useState({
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
    itemEstoqueId: '',
    observacao: '',
    operacaoId: ''
  });

  const q = busca.trim().toLowerCase();
  const compras = visiveis.compras.filter((c) => {
    if (filtroModalidade !== 'todas' && c.modalidade !== filtroModalidade) return false;
    if (filtroStatus !== 'todos' && c.status !== filtroStatus) return false;
    if (q) {
      const forn = (c.cotacoes || []).map((cot) => cot.fornecedor).join(' ');
      if (!`${c.item} ${c.ordem || ''} ${c.responsavel} ${forn}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const totalGeral = visiveis.compras
    .filter((c) => c.status !== 'recusada')
    .reduce((acc, c) => acc + (Number(c.valorTotal) || 0), 0);
  const totalAguardando = visiveis.compras
    .filter((c) => c.status === 'aguardando_aprovacao')
    .reduce((acc, c) => acc + (Number(c.valorTotal) || 0), 0);
  const totalEntregue = visiveis.compras
    .filter((c) => c.status === 'entregue')
    .reduce((acc, c) => acc + (Number(c.valorTotal) || 0), 0);

  async function submitFormal(e) {
    e.preventDefault();
    if (!formalForm.item.trim() || !formalForm.valorTotal) return;
    const ok = await onRegisterFormal(formalForm);
    if (!ok) return;
    setFormalForm({
      item: '',
      quantidadeTotal: 1,
      valorTotal: '',
      setorId: ehCapitao ? 'eletrica' : currentUser.setorId,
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

  function openEditModal(cmp) {
    setEditForm({
      item: cmp.item || '',
      quantidadeTotal: cmp.quantidadeTotal || 1,
      valorTotal: cmp.valorTotal ?? '',
      fornecedor: cmp.cotacoes?.[0]?.fornecedor || '',
      fornecedorAlt: cmp.cotacoes?.[1]?.fornecedor || '',
      valorAlt: cmp.cotacoes?.[1]?.valor ?? '',
      visibilidade: cmp.visibilidade || 'setor',
      atividadeId: cmp.atividadeId || '',
      ataId: cmp.ataId || '',
      comprovante: cmp.comprovante || ''
    });
    setModalEditar(cmp);
  }

  async function submitEdit(e) {
    e.preventDefault();
    if (!modalEditar || !onEdit) return;
    const ok = await onEdit(modalEditar.id, editForm);
    if (ok) setModalEditar(null);
  }

  function openReceiveModal(cmp) {
    const restante = Math.max(1, cmp.quantidadeTotal - cmp.quantidadeRecebida);
    const matchEstoque = (visiveis.estoque || []).find(
      (i) => i.setorId === cmp.setorId && i.nome.trim().toLowerCase() === cmp.item.trim().toLowerCase()
    );
    setReceiveForm({
      quantidade: restante,
      itemEstoqueId: matchEstoque?.id || '',
      observacao: '',
      operacaoId: `op-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
    });
    setModalReceber(cmp);
  }

  async function submitReceive(e) {
    e.preventDefault();
    if (!modalReceber) return;
    const ok = await onReceive(modalReceber.id, receiveForm);
    if (ok) setModalReceber(null);
  }


  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#024ED7]">
            {currentUser.setor}{currentUser.subsetor ? ` › ${currentUser.subsetor}` : ''}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Compras
          </h1>
          <p className="mt-1 text-sm text-slate-500">Solicitações formais com cotações, aprovação e entregas parciais.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => setModalFormal(true)}>
            <ShieldCheck className="h-4 w-4" />
            Solicitação formal
          </Button>
        </div>
      </div>

      {/* Resumo financeiro */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Total ativo</p>
          <p className="mt-1 font-mono-tech text-lg font-bold text-slate-900">{formatCurrency(totalGeral)}</p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Aguardando aprovação</p>
          <p className="mt-1 font-mono-tech text-lg font-bold text-[#C2410C]">{formatCurrency(totalAguardando)}</p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Entregue</p>
          <p className="mt-1 font-mono-tech text-lg font-bold text-emerald-700">{formatCurrency(totalEntregue)}</p>
        </Card>
      </div>

      {/* Filtro */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
        <div className="relative flex-1 max-w-sm">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className={cn(INPUT_CLASS, 'pl-9 py-1.5 text-xs')}
            placeholder="Buscar item, ordem ou fornecedor..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'todas', label: 'Todas' },
            { id: 'rapida', label: 'Histórico anterior' },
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
        <select
          className={cn(INPUT_CLASS, 'sm:w-48 py-1.5 text-xs')}
          value={filtroStatus}
          onChange={(e) => setFiltroStatus(e.target.value)}
        >
          <option value="todos">Todos os status</option>
          <option value="aguardando_aprovacao">Aguardando aprovação</option>
          <option value="aprovada">Aprovada</option>
          <option value="em_compra">Em compra</option>
          <option value="parcial">Entrega parcial</option>
          <option value="entregue">Entregue</option>
          <option value="recusada">Recusada</option>
        </select>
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
            cmp.status !== 'recusada' &&
            cmp.quantidadeRecebida < cmp.quantidadeTotal &&
            podeRegistrarRecebimento(currentUser, cmp);
          const podeAprovar =
            cmp.status === 'aguardando_aprovacao' && podeAprovarCompra(currentUser, cmp);
          const podeExcluir =
            onDelete &&
            cmp.quantidadeRecebida === 0 &&
            (isCapitao(currentUser) ||
              cmp.responsavelId === currentUser.id ||
              (isGestaoSetor(currentUser) && cmp.setorId === currentUser.setorId));

          return (
            <Card key={cmp.id} className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={cmp.modalidade === 'rapida' ? 'sky' : 'royal'}>
                      {cmp.modalidade === 'rapida' ? 'Histórico anterior' : 'Formal'}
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

              {cmp.status === 'recusada' && cmp.motivoRecusa && (
                <div className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs text-[#C2410C]">
                  <strong>Recusada{cmp.recusadaPor ? ` por ${cmp.recusadaPor}` : ''}:</strong> {cmp.motivoRecusa}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                {cmp.status === 'aguardando_aprovacao' && !podeAprovar && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 mr-auto">
                    <Lock className="h-3.5 w-3.5" />
                    Aguardando conta com permissão de aprovação neste setor.
                  </span>
                )}
                {podeExcluir && onEdit && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-slate-500 hover:text-[#024ED7]"
                    onClick={() => openEditModal(cmp)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </Button>
                )}
                {podeExcluir && (
                  confirmDeleteId === cmp.id ? (
                    <div className="flex items-center gap-1.5 mr-auto">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={isBusy}
                        className="text-red-600 hover:bg-red-50"
                        onClick={() => {
                          onDelete(cmp.id);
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
                      className="text-slate-400 hover:text-red-600 hover:bg-red-50 mr-auto"
                      onClick={() => setConfirmDeleteId(cmp.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Excluir
                    </Button>
                  )
                )}
                {podeAprovar && onReject && (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => {
                      setModalRecusar(cmp);
                      setMotivoRecusa('');
                    }}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Recusar
                  </Button>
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

      {/* Modal: Solicitação formal */}
      <Modal
        open={modalFormal}
        onClose={() => setModalFormal(false)}
        title="Solicitação formal de compra"
        subtitle="Sujeita à aprovação de uma conta autorizada no mesmo setor."
      >
        <form onSubmit={submitFormal} className="space-y-4">
          <div>
            <label className={LABEL_CLASS} htmlFor="compra-campo-1">Material / item</label>
            <input id="compra-campo-1"
              required
              className={INPUT_CLASS}
              value={formalForm.item}
              onChange={(e) => setFormalForm({ ...formalForm, item: e.target.value })}
            />
          </div>
          {ehCapitao && (
            <div>
              <label className={LABEL_CLASS} htmlFor="compra-campo-2">Setor</label>
              <select id="compra-campo-2"
                className={INPUT_CLASS}
                value={formalForm.setorId}
                onChange={(e) => setFormalForm({ ...formalForm, setorId: e.target.value })}
              >
                {SETORES_OFICIAIS.map((s) => (
                  <option key={s.id} value={s.id}>{s.nome}</option>
                ))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS} htmlFor="compra-campo-3">Quantidade total</label>
              <input id="compra-campo-3"
                type="number"
                min="1"
                step="1"
                required
                className={INPUT_CLASS}
                value={formalForm.quantidadeTotal}
                onChange={(e) => setFormalForm({ ...formalForm, quantidadeTotal: e.target.value })}
              />
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="compra-campo-4">Melhor cotação (R$)</label>
              <input id="compra-campo-4"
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
              <label className={LABEL_CLASS} htmlFor="compra-campo-5">Fornecedor principal</label>
              <input id="compra-campo-5"
                className={INPUT_CLASS}
                value={formalForm.fornecedor}
                onChange={(e) => setFormalForm({ ...formalForm, fornecedor: e.target.value })}
              />
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="compra-campo-6">Visibilidade</label>
              <select id="compra-campo-6"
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
              <label className={LABEL_CLASS} htmlFor="compra-campo-7">2ª cotação — fornecedor (opcional)</label>
              <input id="compra-campo-7"
                className={INPUT_CLASS}
                value={formalForm.fornecedorAlt}
                onChange={(e) => setFormalForm({ ...formalForm, fornecedorAlt: e.target.value })}
              />
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="compra-campo-8">2ª cotação — valor (R$)</label>
              <input id="compra-campo-8"
                type="number"
                step="0.01"
                min="0"
                className={INPUT_CLASS}
                value={formalForm.valorAlt}
                onChange={(e) => setFormalForm({ ...formalForm, valorAlt: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className={LABEL_CLASS} htmlFor="compra-campo-9">Atividade vinculada (opcional)</label>
            <select id="compra-campo-9"
              className={INPUT_CLASS}
              value={formalForm.atividadeId}
              onChange={(e) => setFormalForm({ ...formalForm, atividadeId: e.target.value })}
            >
              <option value="">Sem vínculo</option>
              {visiveis.atividades.map((at) => (
                <option key={at.id} value={at.id}>
                  {at.codigo} — {at.titulo}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS} htmlFor="compra-campo-10">Ata de compra (opcional)</label>
              <select id="compra-campo-10"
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
              <label className={LABEL_CLASS} htmlFor="compra-campo-11">Comprovante / cotação</label>
              <input id="compra-campo-11"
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
              <label className={LABEL_CLASS} htmlFor="compra-campo-12">Quantidade recebida agora</label>
              <input id="compra-campo-12"
                type="number"
                min="1"
                step="1"
                max={modalReceber.quantidadeTotal - modalReceber.quantidadeRecebida}
                required
                className={INPUT_CLASS}
                value={receiveForm.quantidade}
                onChange={(e) => setReceiveForm({ ...receiveForm, quantidade: e.target.value })}
              />
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="compra-campo-13">Dar entrada em (estoque do setor)</label>
              <select id="compra-campo-13"
                className={INPUT_CLASS}
                value={receiveForm.itemEstoqueId}
                onChange={(e) => setReceiveForm({ ...receiveForm, itemEstoqueId: e.target.value })}
              >
                <option value="">Criar automaticamente / vincular pelo nome</option>
                {(visiveis.estoque || []).map((it) => (
                  <option key={it.id} value={it.id}>
                    {it.nome} (saldo atual: {it.saldo} {it.unidade})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS} htmlFor="compra-campo-14">Observação</label>
              <input id="compra-campo-14"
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
              <Button type="submit" variant="primary" disabled={isBusy}>
                Confirmar entrega
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal: Recusar solicitação formal */}
      <Modal
        open={Boolean(modalRecusar)}
        onClose={() => setModalRecusar(null)}
        title="Recusar solicitação de compra"
        subtitle={modalRecusar ? modalRecusar.item : ''}
      >
        {modalRecusar && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!motivoRecusa.trim()) return;
              const ok = await onReject?.(modalRecusar.id, motivoRecusa);
              if (ok) setModalRecusar(null);
            }}
            className="space-y-4"
          >
            <div>
              <label className={LABEL_CLASS} htmlFor="compra-campo-15">Motivo da recusa</label>
              <textarea id="compra-campo-15"
                rows={3}
                required
                className={INPUT_CLASS}
                placeholder="Ex.: Valor acima do orçamento aprovado — buscar nova cotação."
                value={motivoRecusa}
                onChange={(e) => setMotivoRecusa(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setModalRecusar(null)}>
                Cancelar
              </Button>
              <Button type="submit" variant="accent" disabled={isBusy}>
                Confirmar recusa
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal: Editar compra (antes do recebimento) */}
      <Modal
        open={Boolean(modalEditar)}
        onClose={() => setModalEditar(null)}
        title="Editar compra"
        subtitle={
          modalEditar
            ? modalEditar.status === 'recusada'
              ? 'Ao salvar, a solicitação recusada volta para "Aguardando aprovação".'
              : modalEditar.item
            : ''
        }
      >
        {modalEditar && (
          <form onSubmit={submitEdit} className="space-y-4">
            <div>
              <label className={LABEL_CLASS} htmlFor="compra-campo-16">Material / item</label>
              <input id="compra-campo-16"
                required
                className={INPUT_CLASS}
                value={editForm.item}
                onChange={(e) => setEditForm({ ...editForm, item: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS} htmlFor="compra-campo-17">Quantidade total</label>
                <input id="compra-campo-17"
                  type="number"
                  min="1"
                  step="1"
                  required
                  className={INPUT_CLASS}
                  value={editForm.quantidadeTotal}
                  onChange={(e) => setEditForm({ ...editForm, quantidadeTotal: e.target.value })}
                />
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="compra-campo-18">Valor total (R$)</label>
                <input id="compra-campo-18"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  className={INPUT_CLASS}
                  value={editForm.valorTotal}
                  onChange={(e) => setEditForm({ ...editForm, valorTotal: e.target.value })}
                />
              </div>
            </div>
            {modalEditar.modalidade === 'formal' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLASS} htmlFor="compra-campo-19">Fornecedor principal</label>
                  <input id="compra-campo-19"
                    className={INPUT_CLASS}
                    value={editForm.fornecedor}
                    onChange={(e) => setEditForm({ ...editForm, fornecedor: e.target.value })}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS} htmlFor="compra-campo-20">2ª cotação — fornecedor</label>
                  <input id="compra-campo-20"
                    className={INPUT_CLASS}
                    value={editForm.fornecedorAlt}
                    onChange={(e) => setEditForm({ ...editForm, fornecedorAlt: e.target.value })}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS} htmlFor="compra-campo-21">2ª cotação — valor (R$)</label>
                  <input id="compra-campo-21"
                    type="number"
                    step="0.01"
                    min="0"
                    className={INPUT_CLASS}
                    value={editForm.valorAlt}
                    onChange={(e) => setEditForm({ ...editForm, valorAlt: e.target.value })}
                  />
                </div>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS} htmlFor="compra-campo-22">Visibilidade</label>
                <select id="compra-campo-22"
                  className={INPUT_CLASS}
                  value={editForm.visibilidade}
                  onChange={(e) => setEditForm({ ...editForm, visibilidade: e.target.value })}
                >
                  <option value="setor">Compartilhada no setor</option>
                  <option value="subsetor">Exclusiva do subsetor</option>
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="compra-campo-23">Comprovante / cotação</label>
                <input id="compra-campo-23"
                  className={INPUT_CLASS}
                  value={editForm.comprovante}
                  onChange={(e) => setEditForm({ ...editForm, comprovante: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS} htmlFor="compra-campo-24">Atividade (opcional)</label>
                <select id="compra-campo-24"
                  className={INPUT_CLASS}
                  value={editForm.atividadeId}
                  onChange={(e) => setEditForm({ ...editForm, atividadeId: e.target.value })}
                >
                  <option value="">Sem vínculo</option>
                  {visiveis.atividades.map((at) => (
                    <option key={at.id} value={at.id}>
                      {at.codigo} — {at.titulo}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="compra-campo-25">Ata de compra (opcional)</label>
                <select id="compra-campo-25"
                  className={INPUT_CLASS}
                  value={editForm.ataId}
                  onChange={(e) => setEditForm({ ...editForm, ataId: e.target.value })}
                >
                  <option value="">Sem vínculo</option>
                  {visiveis.atas.map((ata) => (
                    <option key={ata.id} value={ata.id}>
                      {ata.codigo} — {ata.titulo}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setModalEditar(null)}>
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
