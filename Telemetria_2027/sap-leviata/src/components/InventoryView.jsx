import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Box,
  Plus,
  Wrench
} from 'lucide-react';
import { DEMO_TODAY, getSetorById, SETORES_OFICIAIS } from '../data/mockData';
import { Badge, Button, Card, INPUT_CLASS, LABEL_CLASS, Modal } from './Ui';
import { cn, formatDateShort } from '../lib/cn';

const MOV_META = {
  entrada: { label: 'Entrada', tone: 'emerald' },
  retirada: { label: 'Retirada', tone: 'orange' },
  devolucao: { label: 'Devolução', tone: 'sky' },
  reserva: { label: 'Reserva', tone: 'violet' },
  ajuste: { label: 'Ajuste', tone: 'neutral' },
  transferencia: { label: 'Transferência', tone: 'royal' }
};

export function InventoryView({
  currentUser,
  visiveis,
  isBusy = false,
  onCreateItem,
  onRegisterMove
}) {
  const [subsetorFiltro, setSubsetorFiltro] = useState('Todos');
  const [modalItem, setModalItem] = useState(false);
  const [modalMov, setModalMov] = useState(null);

  const setorInfo = getSetorById(currentUser.setorId);
  const subsetoresDisponiveis = setorInfo ? setorInfo.subsetores : [];

  const [itemForm, setItemForm] = useState({
    nome: '',
    tipo: 'consumivel',
    categoria: '',
    subsetor: currentUser.subsetor,
    localizacao: '',
    unidade: 'un',
    saldo: 0,
    minimo: 0
  });

  const [movForm, setMovForm] = useState({
    tipo: 'entrada',
    quantidade: 1,
    novoSaldo: 0,
    destinoSetorId: 'eletrica',
    emprestadoPara: currentUser.nome,
    devolucaoPrevista: '2027-01-25',
    atividadeId: '',
    compraId: '',
    motivo: ''
  });

  const itens = (visiveis.estoque || []).filter((item) =>
    subsetorFiltro === 'Todos' ? true : item.subsetor === subsetorFiltro
  );

  const abaixoMinimo = itens.filter(
    (i) => i.tipo === 'consumivel' && i.minimo > 0 && i.saldo < i.minimo
  );
  const atrasados = itens.filter(
    (i) =>
      i.tipo === 'reutilizavel' &&
      i.emprestadoPara &&
      i.devolucaoPrevista &&
      i.devolucaoPrevista < DEMO_TODAY
  );

  function submitItem(e) {
    e.preventDefault();
    if (!itemForm.nome.trim()) return;
    onCreateItem(itemForm);
    setItemForm({
      nome: '',
      tipo: 'consumivel',
      categoria: '',
      subsetor: currentUser.subsetor,
      localizacao: '',
      unidade: 'un',
      saldo: 0,
      minimo: 0
    });
    setModalItem(false);
  }

  function openMove(item) {
    const outroSetor = SETORES_OFICIAIS.find((s) => s.id !== item.setorId);
    setMovForm({
      tipo: item.tipo === 'reutilizavel' && item.emprestadoPara ? 'devolucao' : 'entrada',
      quantidade: 1,
      novoSaldo: item.saldo,
      destinoSetorId: outroSetor?.id || 'eletrica',
      emprestadoPara: currentUser.nome,
      devolucaoPrevista: '2027-01-25',
      atividadeId: '',
      compraId: '',
      motivo: ''
    });
    setModalMov(item);
  }

  function submitMove(e) {
    e.preventDefault();
    if (!modalMov) return;
    const at = visiveis.atividades.find((a) => a.id === movForm.atividadeId);
    onRegisterMove(modalMov.id, {
      ...movForm,
      atividadeCodigo: at?.codigo || ''
    });
    setModalMov(null);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#024ED7]">
            {currentUser.setor} › {currentUser.subsetor}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Estoque
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Consulte saldo disponível, reservas, empréstimos e transferências do seu setor.
          </p>
        </div>

        {currentUser.cargo !== 'Capitão' && (
          <Button variant="primary" onClick={() => setModalItem(true)}>
            <Plus className="h-4 w-4" />
            Cadastrar item
          </Button>
        )}
      </div>

      {/* Alertas rápidos */}
      {(abaixoMinimo.length > 0 || atrasados.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {abaixoMinimo.length > 0 && (
            <div className="rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 flex items-center gap-3">
              <AlertTriangle className="h-4 w-4 text-[#FF6705] shrink-0" />
              <p className="text-xs text-slate-800">
                <strong>{abaixoMinimo.length}</strong> consumíve{abaixoMinimo.length > 1 ? 'is' : 'l'} abaixo do estoque mínimo:{' '}
                {abaixoMinimo.map((i) => i.nome).join(', ')}.
              </p>
            </div>
          )}
          {atrasados.length > 0 && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 flex items-center gap-3">
              <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
              <p className="text-xs text-red-900">
                <strong>{atrasados.length}</strong> devoluç{atrasados.length > 1 ? 'ões atrasadas' : 'ão atrasada'}:{' '}
                {atrasados.map((i) => `${i.nome} (${i.emprestadoPara})`).join(', ')}.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Filtros por subsetor */}
      {subsetoresDisponiveis.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {['Todos', ...subsetoresDisponiveis].map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => setSubsetorFiltro(sub)}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-medium cursor-pointer transition-colors',
                subsetorFiltro === sub
                  ? 'border-[#024ED7]/30 bg-[#024ED7]/10 text-[#024ED7]'
                  : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
              )}
            >
              {sub}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
        <div className="xl:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-3">
          {itens.map((item) => {
            const reservas = item.reservas || [];
            const reservado = reservas.reduce((acc, r) => acc + (Number(r.quantidade) || 0), 0);
            const disponivel = Math.max(0, item.saldo - reservado);
            const critico = item.tipo === 'consumivel' && item.minimo > 0 && disponivel < item.minimo;
            const atrasado =
              item.tipo === 'reutilizavel' &&
              item.emprestadoPara &&
              item.devolucaoPrevista &&
              item.devolucaoPrevista < DEMO_TODAY;
            const setorLabel = getSetorById(item.setorId)?.nome || item.setorId;

            return (
              <Card
                key={item.id}
                className={cn(
                  'space-y-3',
                  atrasado ? 'border-red-300' : critico && 'border-orange-300'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={item.tipo === 'consumivel' ? 'neutral' : 'sky'}>
                        {item.tipo === 'consumivel' ? (
                          <Box className="h-2.5 w-2.5" />
                        ) : (
                          <Wrench className="h-2.5 w-2.5" />
                        )}
                        {item.tipo === 'consumivel' ? 'Consumível' : 'Reutilizável'}
                      </Badge>
                      {critico && <Badge tone="orange">Abaixo do mínimo</Badge>}
                      {atrasado && <Badge tone="orange">Devolução atrasada</Badge>}
                      {!atrasado && item.emprestadoPara && <Badge tone="sky">Emprestado</Badge>}
                    </div>
                    <h3 className="mt-2 text-sm font-semibold text-slate-900">{item.nome}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {setorLabel} · {item.subsetor} · {item.localizacao}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-mono-tech text-xl font-semibold text-slate-900">
                      {disponivel}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      disp. {item.unidade}
                      {reservado > 0 ? ` (${item.saldo} total)` : ''}
                      {item.tipo === 'consumivel' && item.minimo > 0
                        ? ` · mín. ${item.minimo}`
                        : ''}
                    </p>
                  </div>
                </div>

                {reservas.length > 0 && (
                  <div className="rounded-lg bg-violet-50/70 border border-violet-200 px-3 py-2 text-[11px] text-violet-900 space-y-0.5">
                    <p className="font-semibold">Reservas ({reservado} {item.unidade}):</p>
                    {reservas.map((r) => (
                      <p key={r.id}>
                        {r.quantidade} {item.unidade} {r.atividadeCodigo ? `· ${r.atividadeCodigo}` : ''} · {r.por}
                      </p>
                    ))}
                  </div>
                )}

                {item.emprestadoPara && (
                  <div
                    className={cn(
                      'rounded-lg border px-3 py-2 text-xs',
                      atrasado
                        ? 'bg-red-50 border-red-200 text-red-800'
                        : 'bg-slate-50 border-slate-200/80 text-slate-600'
                    )}
                  >
                    Retirado por <strong>{item.emprestadoPara}</strong>
                    {item.devolucaoPrevista
                      ? ` · devolução ${formatDateShort(item.devolucaoPrevista)}`
                      : ''}
                  </div>
                )}

                <div className="flex justify-end pt-1">
                  <Button variant="secondary" size="sm" onClick={() => openMove(item)}>
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                    Movimentar
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Histórico de movimentações */}
        <Card className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">Movimentações recentes</h2>
          {(visiveis.movimentacoesEstoque || []).length === 0 ? (
            <p className="text-xs text-slate-400 py-4">Nenhuma movimentação registrada.</p>
          ) : (
            <div className="space-y-2.5">
              {(visiveis.movimentacoesEstoque || []).map((mov) => {
                const meta = MOV_META[mov.tipo] || MOV_META.entrada;
                const destNome = mov.destinoSetorId
                  ? getSetorById(mov.destinoSetorId)?.nome
                  : null;
                return (
                  <div
                    key={mov.id}
                    className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                        {mov.comprovante && (
                          <span className="font-mono-tech text-[10px] text-[#024ED7] font-medium">
                            {mov.comprovante}
                          </span>
                        )}
                      </div>
                      <span className="font-mono-tech text-[10px] text-slate-400">
                        {formatDateShort(mov.data)}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-900">
                      {mov.itemNome}{' '}
                      <span className="font-mono-tech font-normal text-slate-500">
                        ({mov.quantidade})
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Por {mov.responsavel}
                      {destNome ? ` → ${destNome}` : ''}
                      {mov.motivo ? ` · ${mov.motivo}` : ''}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Modal: Cadastrar item */}
      <Modal
        open={modalItem}
        onClose={() => setModalItem(false)}
        title="Cadastrar item no estoque"
        subtitle={`Inventário do setor ${currentUser.setor}.`}
      >
        <form onSubmit={submitItem} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Nome do item</label>
            <input
              required
              className={INPUT_CLASS}
              placeholder="Ex.: Solda estanho 1mm"
              value={itemForm.nome}
              onChange={(e) => setItemForm({ ...itemForm, nome: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Tipo</label>
              <select
                className={INPUT_CLASS}
                value={itemForm.tipo}
                onChange={(e) => setItemForm({ ...itemForm, tipo: e.target.value })}
              >
                <option value="consumivel">Consumível</option>
                <option value="reutilizavel">Reutilizável</option>
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Subsetor</label>
              <select
                className={INPUT_CLASS}
                value={itemForm.subsetor}
                onChange={(e) => setItemForm({ ...itemForm, subsetor: e.target.value })}
              >
                {subsetoresDisponiveis.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={LABEL_CLASS}>Saldo</label>
              <input
                type="number"
                min="0"
                className={INPUT_CLASS}
                value={itemForm.saldo}
                onChange={(e) => setItemForm({ ...itemForm, saldo: e.target.value })}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Mínimo</label>
              <input
                type="number"
                min="0"
                className={INPUT_CLASS}
                value={itemForm.minimo}
                onChange={(e) => setItemForm({ ...itemForm, minimo: e.target.value })}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Unidade</label>
              <input
                className={INPUT_CLASS}
                value={itemForm.unidade}
                onChange={(e) => setItemForm({ ...itemForm, unidade: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className={LABEL_CLASS}>Localização</label>
            <input
              className={INPUT_CLASS}
              placeholder="Ex.: Gaveta B2 — Oficina"
              value={itemForm.localizacao}
              onChange={(e) => setItemForm({ ...itemForm, localizacao: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setModalItem(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={isBusy}>
              Salvar item
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Movimentar item */}
      <Modal
        open={Boolean(modalMov)}
        onClose={() => setModalMov(null)}
        title="Registrar movimentação"
        subtitle={modalMov ? `${modalMov.nome} · saldo total: ${modalMov.saldo} ${modalMov.unidade}` : ''}
      >
        {modalMov && (
          <form onSubmit={submitMove} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS}>Tipo</label>
                <select
                  className={INPUT_CLASS}
                  value={movForm.tipo}
                  onChange={(e) => setMovForm({ ...movForm, tipo: e.target.value })}
                >
                  <option value="entrada">Entrada</option>
                  <option value="retirada">Retirada / Empréstimo</option>
                  <option value="devolucao">Devolução</option>
                  <option value="reserva">Reserva para atividade</option>
                  <option value="transferencia">Transferência entre setores</option>
                  <option value="ajuste">Ajuste de saldo</option>
                </select>
              </div>
              {movForm.tipo === 'ajuste' ? (
                <div>
                  <label className={LABEL_CLASS}>Novo saldo contado</label>
                  <input
                    type="number"
                    min="0"
                    required
                    className={INPUT_CLASS}
                    value={movForm.novoSaldo}
                    onChange={(e) => setMovForm({ ...movForm, novoSaldo: e.target.value })}
                  />
                </div>
              ) : (
                <div>
                  <label className={LABEL_CLASS}>Quantidade</label>
                  <input
                    type="number"
                    min="1"
                    required
                    className={INPUT_CLASS}
                    value={movForm.quantidade}
                    onChange={(e) => setMovForm({ ...movForm, quantidade: e.target.value })}
                  />
                </div>
              )}
            </div>

            {movForm.tipo === 'transferencia' && (
              <div>
                <label className={LABEL_CLASS}>Setor de destino</label>
                <select
                  className={INPUT_CLASS}
                  value={movForm.destinoSetorId}
                  onChange={(e) => setMovForm({ ...movForm, destinoSetorId: e.target.value })}
                >
                  {SETORES_OFICIAIS.filter((s) => s.id !== modalMov.setorId).map((s) => (
                    <option key={s.id} value={s.id}>{s.nome}</option>
                  ))}
                </select>
              </div>
            )}

            {movForm.tipo === 'retirada' && modalMov.tipo === 'reutilizavel' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLASS}>Emprestado para</label>
                  <input
                    className={INPUT_CLASS}
                    value={movForm.emprestadoPara}
                    onChange={(e) => setMovForm({ ...movForm, emprestadoPara: e.target.value })}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Devolução prevista</label>
                  <input
                    type="date"
                    className={INPUT_CLASS}
                    value={movForm.devolucaoPrevista}
                    onChange={(e) => setMovForm({ ...movForm, devolucaoPrevista: e.target.value })}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLASS}>Atividade (opcional)</label>
                <select
                  className={INPUT_CLASS}
                  value={movForm.atividadeId}
                  onChange={(e) => setMovForm({ ...movForm, atividadeId: e.target.value })}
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
                <label className={LABEL_CLASS}>Compra (opcional)</label>
                <select
                  className={INPUT_CLASS}
                  value={movForm.compraId}
                  onChange={(e) => setMovForm({ ...movForm, compraId: e.target.value })}
                >
                  <option value="">Sem vínculo</option>
                  {visiveis.compras.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.ordem || 'Rápida'} — {c.item}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>Motivo / observação</label>
              <input
                className={INPUT_CLASS}
                placeholder="Ex.: Conferência física da bancada"
                value={movForm.motivo}
                onChange={(e) => setMovForm({ ...movForm, motivo: e.target.value })}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setModalMov(null)}>
                Cancelar
              </Button>
              <Button type="submit" variant="primary" disabled={isBusy}>
                Confirmar movimentação
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
