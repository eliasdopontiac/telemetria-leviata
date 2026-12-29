import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { MotionConfig, motion, useReducedMotion } from 'motion/react';
import { ShieldAlert } from 'lucide-react';
import { PERFIS_DEMO } from './data/mockData';
import { isCapitao, podeAcessarRota } from './lib/permissions';
import { Shell } from './components/Shell';
import { Button, Card, ToastViewport } from './components/Ui';
import {
  adicionarComentarioAtividade,
  adicionarEtapaChecklist,
  agendarReuniaoSetorial,
  alternarEtapaChecklist,
  alternarStatusMembro,
  aprovarCompra,
  atualizarDisponibilidade,
  atualizarEncaminhamentoDiretoria,
  atualizarEtapaEntrega,
  atualizarMembro,
  atualizarReuniaoSetorial,
  atualizarStatusAtividade,
  cadastrarItemEstoque,
  cadastrarMembro,
  criarAtividade,
  criarEvento,
  criarPautaDiretoria,
  editarAtividade,
  filtrarDadosVisiveis,
  gerarCartaoDeEncaminhamento,
  listarConflitosCalendario,
  marcarAvisosLidos,
  moverEtapaChecklist,
  obterEstadoPortal,
  obterResumoProjetoCapitao,
  promoverEtapaParaAtividade,
  publicarAta,
  registrarCompraFormal,
  registrarCompraRapida,
  registrarExcecaoDisponibilidade,
  registrarMovimentacaoEstoque,
  registrarRecebimento,
  removerEtapaChecklist,
  removerExcecaoDisponibilidade,
  renomearEtapaChecklist,
  resetarDadosDemo,
  responderConviteReuniao,
  validarAta
} from './services/sapService';

const OverviewView = lazy(() =>
  import('./components/OverviewView').then((m) => ({ default: m.OverviewView }))
);
const ActivitiesView = lazy(() =>
  import('./components/ActivitiesView').then((m) => ({ default: m.ActivitiesView }))
);
const CalendarView = lazy(() =>
  import('./components/CalendarView').then((m) => ({ default: m.CalendarView }))
);
const MinutesView = lazy(() =>
  import('./components/MinutesView').then((m) => ({ default: m.MinutesView }))
);
const PurchasesView = lazy(() =>
  import('./components/PurchasesView').then((m) => ({ default: m.PurchasesView }))
);
const InventoryView = lazy(() =>
  import('./components/InventoryView').then((m) => ({ default: m.InventoryView }))
);
const MembersView = lazy(() =>
  import('./components/MembersView').then((m) => ({ default: m.MembersView }))
);
const DiretoriaView = lazy(() =>
  import('./components/DiretoriaView').then((m) => ({ default: m.DiretoriaView }))
);
const ProjectView = lazy(() =>
  import('./components/ProjectView').then((m) => ({ default: m.ProjectView }))
);
const LoginView = lazy(() =>
  import('./components/LoginView').then((m) => ({ default: m.LoginView }))
);

const VALID_VIEWS = [
  'inicio',
  'atividades',
  'calendario',
  'atas',
  'compras',
  'estoque',
  'membros',
  'diretoria',
  'projeto',
  'login'
];

function parseHashRoute(hash) {
  const clean = (hash || '').replace(/^#\/?/, '');
  if (!clean) return { view: 'inicio', recordId: null };
  const [segment, ...rest] = clean.split('/');
  if (!VALID_VIEWS.includes(segment)) return { view: 'inicio', recordId: null };
  return { view: segment, recordId: rest.length > 0 ? decodeURIComponent(rest.join('/')) : null };
}

function buildHash(view, recordId = null) {
  return recordId ? `#/${view}/${encodeURIComponent(recordId)}` : `#/${view}`;
}

function LoadingFallback() {
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true">
      <div className="h-28 rounded-2xl bg-slate-200/70" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="h-24 rounded-xl bg-slate-200/60" />
        <div className="h-24 rounded-xl bg-slate-200/60" />
        <div className="h-24 rounded-xl bg-slate-200/60" />
      </div>
    </div>
  );
}

export default function App() {
  const reduceMotion = useReducedMotion();
  const [state, setState] = useState(() => obterEstadoPortal());
  const [route, setRoute] = useState(() => parseHashRoute(window.location.hash));
  const [currentUserId, setCurrentUserId] = useState(
    () => window.localStorage.getItem('sap_leviata_user') || PERFIS_DEMO[0].id
  );
  const [loggedOut, setLoggedOut] = useState(() => route.view === 'login');
  const [isBusy, setIsBusy] = useState(false);
  const [toasts, setToasts] = useState([]);

  const membros = useMemo(
    () => (Array.isArray(state.membros) && state.membros.length > 0 ? state.membros : PERFIS_DEMO),
    [state.membros]
  );

  const currentUser = useMemo(() => {
    const found = membros.find((u) => u.id === currentUserId);
    if (found && found.ativo !== false) return found;
    return membros.find((u) => u.ativo !== false) || PERFIS_DEMO[0];
  }, [membros, currentUserId]);

  const navigate = useCallback((view, recordId = null) => {
    const nextHash = buildHash(view, recordId);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    setRoute({ view, recordId });
    if (view !== 'login') setLoggedOut(false);
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute(window.location.hash);
      setRoute(parsed);
      if (parsed.view === 'login') setLoggedOut(true);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const pushToast = useCallback((message, tone = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const runAction = useCallback(
    async (actionFn, successMessage = null) => {
      if (isBusy) return null;
      setIsBusy(true);
      try {
        const result = await actionFn();
        if (result && result.state) {
          setState(result.state);
        } else if (result && typeof result === 'object' && Array.isArray(result.atividades)) {
          setState(result);
        }
        if (successMessage) pushToast(successMessage, 'success');
        return result;
      } catch (err) {
        pushToast(err?.message || 'Não foi possível concluir a operação.', 'error');
        return null;
      } finally {
        setIsBusy(false);
      }
    },
    [isBusy, pushToast]
  );

  const visiveis = useMemo(
    () => filtrarDadosVisiveis(state, currentUser),
    [state, currentUser]
  );

  const conflitos = useMemo(
    () => listarConflitosCalendario(visiveis.eventos),
    [visiveis.eventos]
  );

  const resumoProjeto = useMemo(
    () => obterResumoProjetoCapitao(state),
    [state]
  );

  function handleSwitchUser(nextUserId) {
    const nextUser = membros.find((u) => u.id === nextUserId);
    if (!nextUser || nextUser.ativo === false) {
      pushToast('Esta conta está desativada.', 'error');
      return;
    }
    setCurrentUserId(nextUser.id);
    try {
      window.localStorage.setItem('sap_leviata_user', nextUser.id);
    } catch {
      // ignora
    }
    setLoggedOut(false);
    if (isCapitao(nextUser)) {
      navigate('projeto');
    } else if (!podeAcessarRota(nextUser, route.view) || route.view === 'login') {
      navigate('inicio');
    } else {
      navigate(route.view);
    }
  }

  function handleLogout() {
    setLoggedOut(true);
    navigate('login');
  }

  function handleClickAlert(aviso) {
    if (aviso.targetView) {
      navigate(aviso.targetView, aviso.targetId || null);
    }
  }

  const activeView = route.view === 'login' ? 'inicio' : route.view;
  const acessoPermitido = podeAcessarRota(currentUser, activeView);

  if (loggedOut || route.view === 'login') {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense fallback={<div className="p-8"><LoadingFallback /></div>}>
          <LoginView
            users={membros}
            onLogin={(id) => handleSwitchUser(id)}
          />
        </Suspense>
        <ToastViewport toasts={toasts} onDismiss={dismissToast} />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <Shell
        activeView={activeView}
        onNavigate={(view) => navigate(view)}
        currentUser={currentUser}
        users={membros}
        onSwitchUser={handleSwitchUser}
        onLogout={handleLogout}
        onResetDemo={() =>
          runAction(() => resetarDadosDemo(), 'Dados de demonstração restaurados.')
        }
        avisos={visiveis.avisos}
        onMarkAlertsRead={() => runAction(() => marcarAvisosLidos(currentUser))}
        onClickAlert={handleClickAlert}
      >
        <Suspense fallback={<LoadingFallback />}>
          <motion.div
            key={`${activeView}-${currentUser.id}`}
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            {!acessoPermitido ? (
              <Card className="max-w-lg mx-auto my-12 p-8 text-center space-y-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-[#C2410C]">
                  <ShieldAlert className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <p className="font-mono-tech text-xs text-slate-400">403 · Acesso restrito</p>
                  <h1 className="text-xl font-bold text-slate-900">
                    Você não tem permissão para esta área
                  </h1>
                  <p className="text-sm text-slate-500">
                    Seu perfil atual ({currentUser.setor} · {currentUser.cargo}) não possui acesso à tela solicitada.
                  </p>
                </div>
                <Button variant="primary" onClick={() => navigate(isCapitao(currentUser) ? 'projeto' : 'inicio')}>
                  Voltar ao início
                </Button>
              </Card>
            ) : (
              <>
                {activeView === 'inicio' && (
                  <OverviewView
                    currentUser={currentUser}
                    visiveis={visiveis}
                    conflitos={conflitos}
                    onNavigate={(view) => navigate(view)}
                  />
                )}

                {activeView === 'atividades' && (
                  <ActivitiesView
                    currentUser={currentUser}
                    membros={membros}
                    visiveis={visiveis}
                    isBusy={isBusy}
                    initialSelectedId={route.recordId}
                    onSelectRecord={(id) => navigate('atividades', id)}
                    onNavigate={(view) => navigate(view)}
                    onCreateActivity={(payload) =>
                      runAction(() => criarAtividade(payload, currentUser), 'Atividade criada.')
                    }
                    onEditActivity={(id, patch) =>
                      runAction(() => editarAtividade(id, patch, currentUser), 'Atividade atualizada.')
                    }
                    onUpdateStatus={(id, status) =>
                      runAction(() => atualizarStatusAtividade(id, status, currentUser), 'Status atualizado.')
                    }
                    onUpdateEtapa={(entregaId, etapaId, patch) =>
                      runAction(() => atualizarEtapaEntrega(entregaId, etapaId, patch, currentUser), 'Etapa atualizada.')
                    }
                    onAddChecklistItem={(atId, texto) =>
                      runAction(() => adicionarEtapaChecklist(atId, texto, currentUser))
                    }
                    onRenameChecklistItem={(atId, etapaId, patch) =>
                      runAction(() => renomearEtapaChecklist(atId, etapaId, patch, currentUser), 'Etapa atualizada.')
                    }
                    onPromoteChecklistItem={(atId, etapaId) =>
                      runAction(() => promoverEtapaParaAtividade(atId, etapaId, currentUser), 'Etapa convertida em atividade.')
                    }
                    onToggleChecklistItem={(atId, etapaId) =>
                      runAction(() => alternarEtapaChecklist(atId, etapaId, currentUser))
                    }
                    onMoveChecklistItem={(atId, etapaId, dir) =>
                      runAction(() => moverEtapaChecklist(atId, etapaId, dir, currentUser))
                    }
                    onRemoveChecklistItem={(atId, etapaId) =>
                      runAction(() => removerEtapaChecklist(atId, etapaId, currentUser))
                    }
                    onAddComment={(atId, texto) =>
                      runAction(() => adicionarComentarioAtividade(atId, texto, currentUser), 'Comentário adicionado.')
                    }
                  />
                )}

                {activeView === 'calendario' && (
                  <CalendarView
                    currentUser={currentUser}
                    membros={membros}
                    state={state}
                    visiveis={visiveis}
                    conflitos={conflitos}
                    isBusy={isBusy}
                    initialEventId={route.recordId}
                    onClearInitialEvent={() => navigate('calendario')}
                    onCreateEvent={(payload) =>
                      runAction(() => criarEvento(payload, currentUser), 'Evento adicionado.')
                    }
                    onUpdateAvailability={(slotKey, status) =>
                      runAction(() => atualizarDisponibilidade(slotKey, status, currentUser))
                    }
                    onAddException={(payload) =>
                      runAction(() => registrarExcecaoDisponibilidade(payload, currentUser), 'Exceção registrada.')
                    }
                    onRemoveException={(id) =>
                      runAction(() => removerExcecaoDisponibilidade(id, currentUser), 'Exceção removida.')
                    }
                    onScheduleMeeting={(payload) =>
                      runAction(() => agendarReuniaoSetorial(payload, currentUser), 'Convite de reunião enviado.')
                    }
                    onRespondRsvp={(eventId, resposta) =>
                      runAction(() => responderConviteReuniao(eventId, resposta, currentUser), 'Resposta de presença registrada.')
                    }
                    onUpdateMeeting={(eventId, patch) =>
                      runAction(
                        () => atualizarReuniaoSetorial(eventId, patch, currentUser),
                        patch.cancelada ? 'Reunião cancelada.' : 'Reunião atualizada.'
                      )
                    }
                  />
                )}

                {activeView === 'atas' && (
                  <MinutesView
                    currentUser={currentUser}
                    visiveis={visiveis}
                    isBusy={isBusy}
                    initialSelectedId={route.recordId}
                    onSelectRecord={(id) => navigate('atas', id)}
                    onNavigate={(view) => navigate(view)}
                    onPublishMinutes={async (payload) => {
                      const res = await runAction(
                        () => publicarAta(payload, currentUser),
                        'Ata enviada para validação (Financeiro e Capitão).'
                      );
                      return res?.ata?.id || null;
                    }}
                    onGenerateCard={(ataId, encId) =>
                      runAction(
                        () => gerarCartaoDeEncaminhamento(ataId, encId, currentUser),
                        'Atividade criada a partir da ata.'
                      )
                    }
                    onValidateAta={(ataId, tipo) =>
                      runAction(
                        () => validarAta(ataId, tipo, currentUser),
                        'Validação registrada.'
                      )
                    }
                  />
                )}

                {activeView === 'compras' && (
                  <PurchasesView
                    currentUser={currentUser}
                    visiveis={visiveis}
                    isBusy={isBusy}
                    onRegisterQuick={(payload) =>
                      runAction(() => registrarCompraRapida(payload, currentUser), 'Compra rápida registrada.')
                    }
                    onRegisterFormal={(payload) =>
                      runAction(() => registrarCompraFormal(payload, currentUser), 'Solicitação enviada para aprovação.')
                    }
                    onApprove={(id) =>
                      runAction(() => aprovarCompra(id, currentUser), 'Compra aprovada e ordem emitida.')
                    }
                    onReceive={(id, dados) =>
                      runAction(() => registrarRecebimento(id, dados, currentUser), 'Recebimento registrado.')
                    }
                  />
                )}

                {activeView === 'estoque' && (
                  <InventoryView
                    currentUser={currentUser}
                    visiveis={visiveis}
                    isBusy={isBusy}
                    onCreateItem={(payload) =>
                      runAction(() => cadastrarItemEstoque(payload, currentUser), 'Item cadastrado no estoque.')
                    }
                    onRegisterMove={(itemId, payload) =>
                      runAction(() => registrarMovimentacaoEstoque(itemId, payload, currentUser), 'Movimentação registrada.')
                    }
                  />
                )}

                {activeView === 'membros' && (
                  <MembersView
                    currentUser={currentUser}
                    state={state}
                    isBusy={isBusy}
                    onCreateMember={(payload) =>
                      runAction(() => cadastrarMembro(payload, currentUser), 'Membro cadastrado.')
                    }
                    onUpdateMember={(membroId, patch) =>
                      runAction(() => atualizarMembro(membroId, patch, currentUser), 'Vínculo atualizado.')
                    }
                    onToggleMemberStatus={(membroId, ativo) =>
                      runAction(
                        () => alternarStatusMembro(membroId, ativo, currentUser),
                        ativo ? 'Conta reativada.' : 'Conta desativada (autoria preservada).'
                      )
                    }
                  />
                )}

                {activeView === 'diretoria' && (
                  <DiretoriaView
                    currentUser={currentUser}
                    diretoria={state.diretoria}
                    isBusy={isBusy}
                    onCreatePauta={(payload) =>
                      runAction(() => criarPautaDiretoria(payload, currentUser), 'Pauta publicada na Diretoria.')
                    }
                    onUpdateEncStatus={(pautaId, encId, status) =>
                      runAction(() => atualizarEncaminhamentoDiretoria(pautaId, encId, status, currentUser))
                    }
                  />
                )}

                {activeView === 'projeto' && (
                  <ProjectView
                    state={state}
                    resumoProjeto={resumoProjeto}
                    currentUser={currentUser}
                    isBusy={isBusy}
                    onNavigate={(view) => navigate(view)}
                    onEditActivity={(id, patch) =>
                      runAction(() => editarAtividade(id, patch, currentUser), 'Prazo atualizado e registrado no histórico.')
                    }
                    onUpdateEtapa={(entregaId, etapaId, patch) =>
                      runAction(() => atualizarEtapaEntrega(entregaId, etapaId, patch, currentUser), 'Etapa atualizada.')
                    }
                  />
                )}
              </>
            )}
          </motion.div>
        </Suspense>
      </Shell>
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </MotionConfig>
  );
}
