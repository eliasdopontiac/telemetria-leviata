import React, { useEffect, useState } from 'react';
import { CalendarDays, Search, UserCheck, UserPlus } from 'lucide-react';
import { DIAS_SEMANA, getSetorById, TURNOS_SEMANA } from '../data/mockData';
import { podeGerenciarMembros } from '../lib/permissions';
import { Badge, Button, Card, INPUT_CLASS, LABEL_CLASS, Modal } from './Ui';
import { cn, formatDateShort } from '../lib/cn';

const DISP_META = {
  livre: { label: 'Livre', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  ocupado: { label: 'Ocupado', cls: 'bg-orange-50 text-[#C2410C] border-orange-200' },
  nao_informado: { label: 'Não informado', cls: 'bg-slate-50 text-slate-400 border-slate-200' }
};

export function MembersView({
  currentUser,
  state,
  isBusy = false,
  onCreateMember,
  onUpdateMember,
  onToggleMemberStatus
}) {
  const [busca, setBusca] = useState('');
  const [subsetorFiltro, setSubsetorFiltro] = useState('Todos');
  const [cargoFiltro, setCargoFiltro] = useState('Todos');
  const [selecionadoId, setSelecionadoId] = useState(null);
  const [modalNovo, setModalNovo] = useState(false);

  const setorInfo = getSetorById(currentUser.setorId);
  const subsetores = setorInfo ? setorInfo.subsetores : [];
  const podeGerir = podeGerenciarMembros(currentUser);

  const [novoForm, setNovoForm] = useState({
    nome: '',
    email: '',
    subsetor: subsetores[0] || currentUser.subsetor,
    cargo: 'Membro'
  });

  const membrosSetor = (state.membros || []).filter((m) => m.setorId === currentUser.setorId);
  const filtrados = membrosSetor.filter((m) => {
    if (subsetorFiltro !== 'Todos' && m.subsetor !== subsetorFiltro) return false;
    if (cargoFiltro !== 'Todos' && m.cargo !== cargoFiltro) return false;
    if (busca.trim() && !m.nome.toLowerCase().includes(busca.trim().toLowerCase())) return false;
    return true;
  });

  const ativo = filtrados.find((m) => m.id === selecionadoId) || filtrados[0] || null;
  const [editVinculo, setEditVinculo] = useState({ subsetor: '', cargo: 'Membro' });

  useEffect(() => {
    if (ativo) {
      setEditVinculo({ subsetor: ativo.subsetor, cargo: ativo.cargo });
    }
  }, [ativo?.id, ativo?.subsetor, ativo?.cargo]);

  const atividadesDoMembro = ativo
    ? state.atividades.filter(
        (a) => a.setorId === currentUser.setorId && a.responsavel === ativo.nome
      )
    : [];
  const dispMembro = ativo ? state.disponibilidade?.[ativo.id] || {} : {};

  function submitNovo(e) {
    e.preventDefault();
    if (!novoForm.nome.trim() || !novoForm.email.trim()) return;
    onCreateMember?.(novoForm);
    setNovoForm({
      nome: '',
      email: '',
      subsetor: subsetores[0] || currentUser.subsetor,
      cargo: 'Membro'
    });
    setModalNovo(false);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-[#024ED7]">
            Gestão do setor · {currentUser.setor}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Membros
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Consulte vínculos, atividades, disponibilidade e gerencie as contas do setor.
          </p>
        </div>

        {podeGerir && (
          <Button variant="primary" onClick={() => setModalNovo(true)}>
            <UserPlus className="h-4 w-4" />
            Cadastrar membro
          </Button>
        )}
      </div>

      {/* Busca e filtros */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className={cn(INPUT_CLASS, 'pl-9')}
            placeholder="Buscar membro por nome..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>

        <select
          className={cn(INPUT_CLASS, 'sm:w-56')}
          value={subsetorFiltro}
          onChange={(e) => setSubsetorFiltro(e.target.value)}
        >
          <option value="Todos">Todos os subsetores</option>
          {subsetores.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <select
          className={cn(INPUT_CLASS, 'sm:w-44')}
          value={cargoFiltro}
          onChange={(e) => setCargoFiltro(e.target.value)}
        >
          <option value="Todos">Todos os cargos</option>
          <option value="Membro">Membro</option>
          <option value="Gerente">Gerente</option>
          <option value="Líder">Líder</option>
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <div className="space-y-2.5">
          {filtrados.map((m) => {
            const selected = ativo?.id === m.id;
            const inativo = m.ativo === false;
            const qtdAt = state.atividades.filter(
              (a) => a.setorId === currentUser.setorId && a.responsavel === m.nome
            ).length;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelecionadoId(m.id)}
                className={cn(
                  'w-full rounded-xl border p-3.5 text-left transition-all cursor-pointer flex items-center gap-3',
                  selected
                    ? 'border-[#024ED7]/40 bg-[#024ED7]/6 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300',
                  inativo && 'opacity-70'
                )}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#024ED7]/10 text-xs font-bold text-[#024ED7]">
                  {m.iniciais}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 truncate">{m.nome}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {m.subsetor} · {m.cargo}
                  </p>
                </div>
                {inativo ? (
                  <Badge tone="orange">Inativo</Badge>
                ) : (
                  <Badge tone="neutral">{qtdAt}</Badge>
                )}
              </button>
            );
          })}
          {filtrados.length === 0 && (
            <p className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-400">
              Nenhum membro encontrado.
            </p>
          )}
        </div>

        <Card className="lg:col-span-2 space-y-5">
          {!ativo ? (
            <p className="text-sm text-slate-400 py-8 text-center">Selecione um membro.</p>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#024ED7]/10 text-sm font-bold text-[#024ED7]">
                    {ativo.iniciais}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-semibold text-slate-900">{ativo.nome}</h2>
                      {ativo.ativo === false && <Badge tone="orange">Conta desativada</Badge>}
                    </div>
                    <p className="text-xs text-slate-500 flex items-center gap-1.5">
                      <UserCheck className="h-3.5 w-3.5 text-[#024ED7]" />
                      {ativo.setor} › {ativo.subsetor} · {ativo.cargo}
                    </p>
                    {ativo.email && (
                      <p className="text-[11px] text-slate-400 mt-0.5">{ativo.email}</p>
                    )}
                  </div>
                </div>

                {podeGerir && ativo.id !== currentUser.id && (
                  <Button
                    variant={ativo.ativo === false ? 'primary' : 'secondary'}
                    size="sm"
                    disabled={isBusy}
                    onClick={() => onToggleMemberStatus?.(ativo.id, ativo.ativo === false)}
                  >
                    {ativo.ativo === false ? 'Reativar conta' : 'Desativar conta'}
                  </Button>
                )}
              </div>

              {/* Editar vínculo */}
              {podeGerir && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onUpdateMember?.(ativo.id, editVinculo);
                  }}
                  className="rounded-lg border border-blue-200/70 bg-blue-50/40 p-3.5 space-y-2.5"
                >
                  <p className="text-xs font-semibold text-slate-800">
                    Vínculo e cargo (atualiza permissões imediatamente)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                    <div>
                      <label className={LABEL_CLASS}>Subsetor</label>
                      <select
                        className={cn(INPUT_CLASS, 'py-1.5 text-xs')}
                        value={editVinculo.subsetor}
                        onChange={(e) => setEditVinculo({ ...editVinculo, subsetor: e.target.value })}
                      >
                        {subsetores.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Cargo</label>
                      <select
                        className={cn(INPUT_CLASS, 'py-1.5 text-xs')}
                        value={editVinculo.cargo}
                        onChange={(e) => setEditVinculo({ ...editVinculo, cargo: e.target.value })}
                      >
                        <option value="Membro">Membro</option>
                        <option value="Gerente">Gerente</option>
                        <option value="Líder">Líder</option>
                      </select>
                    </div>
                    <Button type="submit" variant="primary" size="sm" disabled={isBusy}>
                      Atualizar vínculo
                    </Button>
                  </div>
                </form>
              )}

              {/* Atividades atribuídas */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Atividades atribuídas ({atividadesDoMembro.length})
                </h3>
                {atividadesDoMembro.length === 0 ? (
                  <p className="text-xs text-slate-400">Nenhuma atividade atribuída neste setor.</p>
                ) : (
                  <div className="space-y-2">
                    {atividadesDoMembro.map((at) => (
                      <div
                        key={at.id}
                        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5"
                      >
                        <div>
                          <span className="font-mono-tech text-[10px] text-slate-400 mr-2">
                            {at.codigo}
                          </span>
                          <span className="text-sm font-medium text-slate-900">{at.titulo}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tech text-xs text-slate-500">
                            {formatDateShort(at.prazo)}
                          </span>
                          <Badge tone={at.status === 'aguardando_material' ? 'orange' : at.status === 'concluida' ? 'emerald' : 'royal'}>
                            {at.status.replace('_', ' ')}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Disponibilidade semanal */}
              <div className="space-y-2.5">
                <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <CalendarDays className="h-3.5 w-3.5 text-[#024ED7]" />
                  Disponibilidade semanal
                </h3>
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
                          <td className="p-2 text-left text-slate-600 whitespace-nowrap font-medium">
                            {turno.label}
                          </td>
                          {DIAS_SEMANA.map((dia) => {
                            const key = `${dia}|${turno.id}`;
                            const st = dispMembro[key] || 'nao_informado';
                            const meta = DISP_META[st] || DISP_META.nao_informado;
                            return (
                              <td key={key} className="p-1.5">
                                <span
                                  className={cn(
                                    'inline-block w-full rounded-md border px-2 py-1 text-[10px] font-medium whitespace-nowrap',
                                    meta.cls
                                  )}
                                >
                                  {meta.label}
                                </span>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </Card>
      </div>

      <Modal
        open={modalNovo}
        onClose={() => setModalNovo(false)}
        title="Cadastrar novo membro"
        subtitle={`A conta será vinculada ao setor ${currentUser.setor}.`}
      >
        <form onSubmit={submitNovo} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Nome completo</label>
            <input
              required
              className={INPUT_CLASS}
              placeholder="Ex.: Gabriel Oliveira"
              value={novoForm.nome}
              onChange={(e) => setNovoForm({ ...novoForm, nome: e.target.value })}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>E-mail institucional</label>
            <input
              type="email"
              required
              className={INPUT_CLASS}
              placeholder="gabriel.oliveira@leviata.uea.edu.br"
              value={novoForm.email}
              onChange={(e) => setNovoForm({ ...novoForm, email: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Subsetor</label>
              <select
                className={INPUT_CLASS}
                value={novoForm.subsetor}
                onChange={(e) => setNovoForm({ ...novoForm, subsetor: e.target.value })}
              >
                {subsetores.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Cargo</label>
              <select
                className={INPUT_CLASS}
                value={novoForm.cargo}
                onChange={(e) => setNovoForm({ ...novoForm, cargo: e.target.value })}
              >
                <option value="Membro">Membro</option>
                <option value="Gerente">Gerente</option>
                <option value="Líder">Líder</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setModalNovo(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={isBusy}>
              Cadastrar conta
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
