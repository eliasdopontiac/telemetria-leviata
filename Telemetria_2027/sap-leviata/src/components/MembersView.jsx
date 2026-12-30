import React, { useEffect, useState } from 'react';
import { Cake, CalendarDays, Check, Copy, Link2, Search, Trash2, UserCheck, UserPlus } from 'lucide-react';
import { DIAS_SEMANA, getSetorById, SETORES_OFICIAIS, TURNOS_SEMANA } from '../data/estruturaEquipe';
import { hasGlobalAccess, isDesenvolvedor, podeGerenciarMembros } from '../lib/permissions';
import { Badge, Button, Card, INPUT_CLASS, LABEL_CLASS, Modal } from './Ui';
import { cn, formatDateShort } from '../lib/cn';

const STATUS_LABELS = {
  a_fazer: 'A fazer',
  em_andamento: 'Em andamento',
  aguardando_material: 'Aguardando material',
  concluida: 'Concluída'
};

const DISP_META = {
  livre: { label: 'Livre', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  ocupado: { label: 'Ocupado', cls: 'bg-orange-50 text-[#C2410C] border-orange-200' },
  nao_informado: { label: 'Não informado', cls: 'bg-slate-50 text-slate-400 border-slate-200' }
};

function formatAniversario(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [, mm, dd] = iso.split('-');
  return `${dd}/${mm}`;
}

export function MembersView({
  currentUser,
  state,
  isBusy = false,
  onCreateMember,
  onUpdateMember,
  onDeleteMember,
  onToggleMemberStatus,
  onGenerateInvite
}) {
  const [busca, setBusca] = useState('');
  const [setorFiltro, setSetorFiltro] = useState('Todos');
  const [subsetorFiltro, setSubsetorFiltro] = useState('Todos');
  const [cargoFiltro, setCargoFiltro] = useState('Todos');
  const [selecionadoId, setSelecionadoId] = useState(null);
  const [modalNovo, setModalNovo] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [inviteInfo, setInviteInfo] = useState(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const ehCapitao = hasGlobalAccess(currentUser);
  const ehDev = isDesenvolvedor(currentUser);
  const setorInfo = getSetorById(currentUser.setorId);
  const subsetores = ehCapitao
    ? (setorFiltro !== 'Todos' ? getSetorById(setorFiltro)?.subsetores || [] : [])
    : setorInfo
      ? setorInfo.subsetores
      : [];
  const podeGerir = podeGerenciarMembros(currentUser);

  const [novoForm, setNovoForm] = useState({
    nome: '',
    email: '',
    dataNascimento: '',
    setorId: ehCapitao ? 'eletrica' : currentUser.setorId,
    subsetor: ehCapitao ? '' : (subsetores[0] || currentUser.subsetor),
    cargo: 'Membro',
    gerarConvite: true
  });

  const membrosSetor = (state.membros || []).filter((m) =>
    ehCapitao ? true : m.setorId === currentUser.setorId
  );
  const filtrados = membrosSetor.filter((m) => {
    if (ehCapitao && setorFiltro !== 'Todos' && m.setorId !== setorFiltro) return false;
    if (subsetorFiltro !== 'Todos' && m.subsetor !== subsetorFiltro) return false;
    if (cargoFiltro !== 'Todos' && m.cargo !== cargoFiltro) return false;
    if (busca.trim() && !m.nome.toLowerCase().includes(busca.trim().toLowerCase())) return false;
    return true;
  });

  const ativo = filtrados.find((m) => m.id === selecionadoId) || filtrados[0] || null;
  const [editVinculo, setEditVinculo] = useState({
    nome: '',
    email: '',
    setorId: '',
    subsetor: '',
    cargo: 'Membro',
    dataNascimento: ''
  });

  useEffect(() => {
    if (ativo) {
      setEditVinculo({
        nome: ativo.nome || '',
        email: ativo.email || '',
        setorId: ativo.setorId || '',
        subsetor: ativo.subsetor || '',
        cargo: ativo.cargo || 'Membro',
        dataNascimento: ativo.dataNascimento || ''
      });
      setConfirmDeleteId(null);
    }
  }, [ativo?.id, ativo?.nome, ativo?.email, ativo?.setorId, ativo?.subsetor, ativo?.cargo, ativo?.dataNascimento]);

  const atividadesDoMembro = ativo
    ? state.atividades.filter((a) => {
        if (a.responsaveisTodos && a.setorId === ativo.setorId) return true;
        if (Array.isArray(a.responsaveisIds) && a.responsaveisIds.includes(ativo.id)) return true;
        return a.responsavelId ? a.responsavelId === ativo.id : a.responsavel === ativo.nome;
      })
    : [];
  const dispMembro = ativo ? state.disponibilidade?.[ativo.id] || {} : {};

  async function submitNovo(e) {
    e.preventDefault();
    if (!novoForm.nome.trim()) return;
    if (novoForm.gerarConvite && !novoForm.email.trim()) return;
    const res = await onCreateMember?.(novoForm);
    if (!res) return;
    const createdId = res?.membro?.id;
    if (createdId) {
      setSelecionadoId(createdId);
      if (res?.convitePath) {
        setCopiedInvite(false);
        setInviteInfo({
          membroId: createdId,
          url: `${window.location.origin}${res.convitePath}`,
          expiraEm: res.expiraEm
        });
      }
    }
    const resetSetor = ehCapitao ? 'eletrica' : currentUser.setorId;
    setNovoForm({
      nome: '',
      email: '',
      dataNascimento: '',
      setorId: resetSetor,
      subsetor: ehCapitao ? '' : (getSetorById(resetSetor)?.subsetores[0] || currentUser.subsetor),
      cargo: 'Membro',
      gerarConvite: true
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

        {podeGerir && onCreateMember && (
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

        {ehCapitao && (
          <select
            className={cn(INPUT_CLASS, 'sm:w-52')}
            value={setorFiltro}
            onChange={(e) => {
              setSetorFiltro(e.target.value);
              setSubsetorFiltro('Todos');
            }}
          >
            <option value="Todos">Todos os setores</option>
            {SETORES_OFICIAIS.map((s) => (
              <option key={s.id} value={s.id}>{s.nome}</option>
            ))}
          </select>
        )}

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
          {ehCapitao && <option value="Capitão">Capitão</option>}
          {ehCapitao && <option value="Desenvolvedor">Desenvolvedor</option>}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <div className="space-y-2.5">
          {filtrados.map((m) => {
            const selected = ativo?.id === m.id;
            const inativo = m.ativo === false;
            const qtdAt = state.atividades.filter((a) => {
              if (a.responsaveisTodos && a.setorId === m.setorId) return true;
              if (Array.isArray(a.responsaveisIds) && a.responsaveisIds.includes(m.id)) return true;
              return a.responsavelId ? a.responsavelId === m.id : a.responsavel === m.nome;
            }).length;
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
                    {[m.subsetor, m.cargo].filter(Boolean).join(' · ')}
                    {!m.temSenha && m.ativo !== false ? ' · Aguardando convite' : ''}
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
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold text-slate-900">{ativo.nome}</h2>
                      {ativo.ativo === false ? (
                        <Badge tone="orange">Conta desativada</Badge>
                      ) : ativo.temSenha ? (
                        <Badge tone="emerald">Conta ativa</Badge>
                      ) : (
                        <Badge tone="neutral">Aguardando convite</Badge>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 flex items-center gap-1.5">
                      <UserCheck className="h-3.5 w-3.5 text-[#024ED7]" />
                      {ativo.setor}{ativo.subsetor ? ` › ${ativo.subsetor}` : ''} · {ativo.cargo}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {ativo.email || 'E-mail ainda não cadastrado'}
                    </p>
                    {ativo.dataNascimento && (
                      <div className="mt-1.5">
                        <Badge tone="pink">
                          <Cake className="h-3 w-3" />
                          Aniversário: {formatAniversario(ativo.dataNascimento)}
                        </Badge>
                      </div>
                    )}
                  </div>
                </div>

                {podeGerir && (onGenerateInvite || onToggleMemberStatus || onDeleteMember) && (
                  <div className="flex flex-wrap items-center gap-2">
                    {onGenerateInvite && ativo.ativo !== false && (
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={isBusy || !ativo.email}
                        title={!ativo.email ? 'Cadastre um e-mail real para gerar convite' : undefined}
                        onClick={async () => {
                          setCopiedInvite(false);
                          const res = await onGenerateInvite(ativo.id);
                          if (res?.convitePath) {
                            setInviteInfo({
                              membroId: ativo.id,
                              url: `${window.location.origin}${res.convitePath}`,
                              expiraEm: res.expiraEm
                            });
                          }
                        }}
                      >
                        <Link2 className="h-3.5 w-3.5" />
                        Gerar link de convite (72h)
                      </Button>
                    )}
                    {ativo.id !== currentUser.id && onToggleMemberStatus && (
                    <Button
                      variant={ativo.ativo === false ? 'primary' : 'secondary'}
                      size="sm"
                      disabled={isBusy}
                      onClick={() => onToggleMemberStatus?.(ativo.id, ativo.ativo === false)}
                    >
                      {ativo.ativo === false ? 'Reativar conta' : 'Desativar conta'}
                    </Button>
                    )}
                    {ativo.id !== currentUser.id && onDeleteMember && (
                      confirmDeleteId === ativo.id ? (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isBusy}
                            className="text-red-600 hover:bg-red-50"
                            onClick={async () => {
                              await onDeleteMember(ativo.id);
                              setConfirmDeleteId(null);
                              setSelecionadoId(null);
                            }}
                          >
                            Confirmar exclusão
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => setConfirmDeleteId(null)}>
                            Cancelar
                          </Button>
                        </>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => setConfirmDeleteId(ativo.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Excluir
                        </Button>
                      )
                    )}
                  </div>
                )}
              </div>

              {inviteInfo && inviteInfo.membroId === ativo.id && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 space-y-2 text-xs">
                  <p className="font-semibold text-emerald-900">
                    Link único de convite gerado (válido por 72h)
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      readOnly
                      value={inviteInfo.url}
                      className={cn(INPUT_CLASS, 'bg-white py-1.5 font-mono-tech text-[11px] flex-1')}
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        navigator.clipboard?.writeText(inviteInfo.url);
                        setCopiedInvite(true);
                      }}
                    >
                      {copiedInvite ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedInvite ? 'Copiado' : 'Copiar'}
                    </Button>
                  </div>
                </div>
              )}

              {/* Editar vínculo */}
              {podeGerir && onUpdateMember && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onUpdateMember?.(ativo.id, editVinculo);
                  }}
                  className="rounded-lg border border-blue-200/70 bg-blue-50/40 p-3.5 space-y-2.5"
                >
                  <p className="text-xs font-semibold text-slate-800">
                    Dados e vínculo (atualiza permissões imediatamente)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className={LABEL_CLASS}>Nome</label>
                      <input
                        required
                        className={cn(INPUT_CLASS, 'py-1.5 text-xs')}
                        value={editVinculo.nome}
                        onChange={(e) => setEditVinculo({ ...editVinculo, nome: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>E-mail</label>
                      <input
                        type="email"
                        required={Boolean(ativo.temSenha)}
                        placeholder="nome@dominio.com"
                        className={cn(INPUT_CLASS, 'py-1.5 text-xs')}
                        value={editVinculo.email}
                        onChange={(e) => setEditVinculo({ ...editVinculo, email: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 items-end">
                    {ehCapitao && (
                      <div>
                        <label className={LABEL_CLASS}>Setor</label>
                        <select
                          disabled={ativo.cargo === 'Desenvolvedor' || (ativo.cargo === 'Capitão' && !ehDev) || editVinculo.cargo === 'Capitão'}
                          className={cn(INPUT_CLASS, 'py-1.5 text-xs disabled:opacity-60')}
                          value={editVinculo.setorId}
                          onChange={(e) => {
                            const nextSetor = e.target.value;
                            const nextSub = getSetorById(nextSetor)?.subsetores[0] || '';
                            setEditVinculo({ ...editVinculo, setorId: nextSetor, subsetor: nextSub });
                          }}
                        >
                          {(ativo.setorId === 'equipe' || editVinculo.cargo === 'Capitão') && (
                            <option value="equipe">Equipe Leviatã</option>
                          )}
                          {SETORES_OFICIAIS.map((s) => (
                            <option key={s.id} value={s.id}>{s.nome}</option>
                          ))}
                        </select>
                      </div>
                    )}
                    <div>
                      <label className={LABEL_CLASS}>Subsetor</label>
                      <select
                        disabled={ativo.cargo === 'Desenvolvedor' || (ativo.cargo === 'Capitão' && !ehDev)}
                        className={cn(INPUT_CLASS, 'py-1.5 text-xs disabled:opacity-60')}
                        value={editVinculo.subsetor}
                        onChange={(e) => setEditVinculo({ ...editVinculo, subsetor: e.target.value })}
                      >
                        <option value="">Geral do setor</option>
                        {editVinculo.setorId === 'equipe' && (
                          <option value="Coordenação Geral">Coordenação Geral</option>
                        )}
                        {(getSetorById(editVinculo.setorId)?.subsetores || []).map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Cargo</label>
                      <select
                        disabled={ativo.cargo === 'Desenvolvedor' || (ativo.cargo === 'Capitão' && !ehDev)}
                        className={cn(INPUT_CLASS, 'py-1.5 text-xs disabled:opacity-60')}
                        value={editVinculo.cargo}
                        onChange={(e) => {
                          const nextCargo = e.target.value;
                          if (nextCargo === 'Capitão') {
                            setEditVinculo({
                              ...editVinculo,
                              cargo: nextCargo,
                              setorId: 'equipe',
                              subsetor: 'Coordenação Geral'
                            });
                          } else {
                            const nextSetor = editVinculo.setorId === 'equipe' ? 'eletrica' : editVinculo.setorId;
                            const nextSub = editVinculo.setorId === 'equipe' ? '' : editVinculo.subsetor;
                            setEditVinculo({
                              ...editVinculo,
                              cargo: nextCargo,
                              setorId: nextSetor,
                              subsetor: nextSub
                            });
                          }
                        }}
                      >
                        {(ativo.cargo === 'Capitão' || ehDev) && (
                          <option value="Capitão">Capitão</option>
                        )}
                        {ativo.cargo === 'Desenvolvedor' && (
                          <option value="Desenvolvedor">Desenvolvedor</option>
                        )}
                        <option value="Membro">Membro</option>
                        <option value="Gerente">Gerente</option>
                        <option value="Líder">Líder</option>
                      </select>
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Data de nascimento</label>
                      <input
                        type="date"
                        className={cn(INPUT_CLASS, 'py-1.5 text-xs')}
                        value={editVinculo.dataNascimento}
                        onChange={(e) => setEditVinculo({ ...editVinculo, dataNascimento: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <Button type="submit" variant="primary" size="sm" disabled={isBusy}>
                      Salvar alterações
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
                            {STATUS_LABELS[at.status] || at.status}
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
        subtitle={
          ehCapitao
            ? 'Defina setor, cargo e e-mail para liberar o acesso ao portal.'
            : `A conta será vinculada ao setor ${currentUser.setor}.`
        }
      >
        <form onSubmit={submitNovo} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Nome completo</label>
            <input
              required
              className={INPUT_CLASS}
              placeholder="Nome completo"
              value={novoForm.nome}
              onChange={(e) => setNovoForm({ ...novoForm, nome: e.target.value })}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>
              E-mail {novoForm.gerarConvite ? '' : '(opcional)'}
            </label>
            <input
              type="email"
              required={Boolean(novoForm.gerarConvite)}
              className={INPUT_CLASS}
              placeholder="nome@dominio.com"
              value={novoForm.email}
              onChange={(e) => setNovoForm({ ...novoForm, email: e.target.value })}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Data de nascimento (opcional)</label>
            <input
              type="date"
              className={INPUT_CLASS}
              value={novoForm.dataNascimento}
              onChange={(e) => setNovoForm({ ...novoForm, dataNascimento: e.target.value })}
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Aparece automaticamente no calendário da equipe.
            </p>
          </div>
          {ehCapitao && (
            <div>
              <label className={LABEL_CLASS}>Setor</label>
              <select
                disabled={novoForm.cargo === 'Capitão'}
                className={cn(INPUT_CLASS, 'disabled:opacity-60')}
                value={novoForm.setorId}
                onChange={(e) => {
                  const nextSetor = e.target.value;
                  setNovoForm({ ...novoForm, setorId: nextSetor, subsetor: '' });
                }}
              >
                {novoForm.cargo === 'Capitão' ? (
                  <option value="equipe">Equipe Leviatã</option>
                ) : (
                  SETORES_OFICIAIS.map((s) => (
                    <option key={s.id} value={s.id}>{s.nome}</option>
                  ))
                )}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Subsetor</label>
              <select
                className={INPUT_CLASS}
                value={novoForm.subsetor}
                onChange={(e) => setNovoForm({ ...novoForm, subsetor: e.target.value })}
              >
                <option value="">Geral do setor</option>
                {novoForm.setorId === 'equipe' && (
                  <option value="Coordenação Geral">Coordenação Geral</option>
                )}
                {(getSetorById(novoForm.setorId)?.subsetores || subsetores).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Cargo</label>
              <select
                className={INPUT_CLASS}
                value={novoForm.cargo}
                onChange={(e) => {
                  const nextCargo = e.target.value;
                  if (nextCargo === 'Capitão') {
                    setNovoForm({
                      ...novoForm,
                      cargo: nextCargo,
                      setorId: 'equipe',
                      subsetor: 'Coordenação Geral'
                    });
                  } else {
                    const nextSetor = novoForm.setorId === 'equipe' ? 'eletrica' : novoForm.setorId;
                    const nextSub = novoForm.setorId === 'equipe' ? '' : novoForm.subsetor;
                    setNovoForm({
                      ...novoForm,
                      cargo: nextCargo,
                      setorId: nextSetor,
                      subsetor: nextSub
                    });
                  }
                }}
              >
                <option value="Membro">Membro</option>
                <option value="Gerente">Gerente</option>
                <option value="Líder">Líder</option>
                {ehDev && <option value="Capitão">Capitão</option>}
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              className="rounded border-slate-300 text-[#024ED7] focus:ring-[#024ED7]"
              checked={Boolean(novoForm.gerarConvite)}
              onChange={(e) => setNovoForm({ ...novoForm, gerarConvite: e.target.checked })}
            />
            Já gerar link de convite (72h) ao cadastrar
          </label>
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
