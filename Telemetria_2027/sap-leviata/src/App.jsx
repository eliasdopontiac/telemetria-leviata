import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { MotionConfig, motion, useReducedMotion } from 'motion/react';
import { ShieldAlert } from 'lucide-react';
import { hasGlobalAccess, isCapitao, podeAcessarRota } from './lib/permissions';
import {
  apiAcceptInvite,
  apiAddChecklist,
  apiAddComentario,
  apiCicloAtividade,
  apiCreateAtividade,
  apiCreateInvite,
  apiCreateMembro,
  apiDeleteAtividade,
  apiDeleteChecklist,
  apiDeleteComentario,
  apiDeleteMembro,
  apiListAtividades,
  apiListEventosCalendario,
  apiListMembros,
  apiLogin,
  apiLogout,
  apiMe,
  apiPatchAtividade,
  apiPatchChecklist,
  apiSaveResultado,
  apiUpdateMembro
} from './services/apiClient';
import { Shell } from './components/Shell';
import { Button, Card, ToastViewport } from './components/Ui';
import { obterResumoProjetoCapitao } from './services/sapService';

const OverviewView = lazy(() => import('./components/OverviewView').then(m => ({ default: m.OverviewView })));
const ActivitiesView = lazy(() => import('./components/ActivitiesView').then(m => ({ default: m.ActivitiesView })));
const AssemblyView = lazy(() => import('./components/AssemblyView').then(m => ({ default: m.AssemblyView })));
const CalendarView = lazy(() => import('./components/CalendarView').then(m => ({ default: m.CalendarView })));
const MembersView = lazy(() => import('./components/MembersView').then(m => ({ default: m.MembersView })));
const ProjectView = lazy(() => import('./components/ProjectView').then(m => ({ default: m.ProjectView })));
const LoginView = lazy(() => import('./components/LoginView').then(m => ({ default: m.LoginView })));
const MODULOS_PENDENTES = { atas: 'Atas', compras: 'Compras', estoque: 'Estoque', diretoria: 'Diretoria' };

async function carregarPortal(user) {
  const [a, m, e] = await Promise.all([apiListAtividades(), apiListMembros(), apiListEventosCalendario()]);
  if (!user || !Array.isArray(a?.atividades) || !Array.isArray(m?.membros)) {
    throw new Error('A API não retornou os dados esperados do portal.');
  }
  return { user, atividades: a.atividades, membros: m.membros, eventos: Array.isArray(e?.eventos) ? e.eventos : [] };
}

const VALID_VIEWS = [
  'inicio',
  'atividades',
  'montagem',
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
  const raw = (hash || '').replace(/^#\/?/, '');
  if (!raw) return { view: 'inicio', recordId: null, inviteToken: null };
  const [pathPart, queryPart = ''] = raw.split('?');
  const inviteToken = new URLSearchParams(queryPart).get('convite');
  const [segment, ...rest] = pathPart.split('/');
  if (!VALID_VIEWS.includes(segment)) return { view: 'inicio', recordId: null, inviteToken };
  return {
    view: segment,
    recordId: rest.length > 0 ? decodeURIComponent(rest.join('/')) : null,
    inviteToken
  };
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
  const [route, setRoute] = useState(() => parseHashRoute(window.location.hash));
  const [portal, setPortal] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [sessionError, setSessionError] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [toasts, setToasts] = useState([]);
  const currentUser = portal?.user;

  const pushToast = useCallback((message, tone = 'success') => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => setToasts((prev) => prev.filter((toast) => toast.id !== id)), 3400);
  }, []);
  const dismissToast = useCallback((id) => setToasts((prev) => prev.filter((toast) => toast.id !== id)), []);

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      try {
        const initialRoute = parseHashRoute(window.location.hash);
        if (initialRoute.inviteToken || initialRoute.view === 'login') return;
        const res = await apiMe();
        const next = await carregarPortal(res?.user);
        if (active) setPortal(next);
      } catch (err) {
        if (active && err?.status !== 401) setSessionError('Não foi possível conectar ao servidor do portal.');
      } finally {
        if (active) setCheckingSession(false);
      }
    }
    restoreSession();
    return () => { active = false; };
  }, []);

  const navigate = useCallback((view, recordId = null) => {
    const nextHash = buildHash(view, recordId);
    if (window.location.hash !== nextHash) window.location.hash = nextHash;
    setRoute({ view, recordId, inviteToken: null });
  }, []);

  useEffect(() => {
    const onHashChange = () => setRoute(parseHashRoute(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  function updateActivities(update) {
    setPortal((prev) => prev && ({ ...prev, atividades: update(prev.atividades) }));
  }

  function updateMembers(update) {
    setPortal((prev) => {
      if (!prev) return prev;
      const nextMembros = update(prev.membros).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
      const updatedSelf = nextMembros.find((item) => item.id === prev.user?.id);
      return {
        ...prev,
        membros: nextMembros,
        user: updatedSelf ? { ...prev.user, ...updatedSelf } : prev.user
      };
    });
  }

  async function runServerAction(action, message) {
    if (isBusy) return null;
    setIsBusy(true);
    try {
      const response = await action();
      if (response?.atividade) {
        updateActivities((prev) => prev.some((item) => item.id === response.atividade.id)
          ? prev.map((item) => item.id === response.atividade.id ? response.atividade : item)
          : [...prev, response.atividade]);
      }
      if (message) pushToast(message);
      return response || true;
    } catch (err) {
      if (err?.status === 401) {
        setPortal(null);
        navigate('login');
      }
      if (err?.status === 409) {
        try {
          const result = await apiListAtividades();
          if (Array.isArray(result?.atividades)) updateActivities(() => result.atividades);
        } catch {
          // Mantém a última lista confirmada caso a atualização falhe.
        }
      }
      pushToast(err?.message || 'Não foi possível concluir a operação.', 'error');
      return null;
    } finally {
      setIsBusy(false);
    }
  }

  async function enterWorkspace(authResponse) {
    setPortal(await carregarPortal(authResponse?.user));
    setSessionError('');
    navigate(hasGlobalAccess(authResponse.user) ? 'atividades' : 'inicio');
  }

  async function handleLogout() {
    await runServerAction(async () => {
      await apiLogout();
      setPortal(null);
      navigate('login');
    });
  }

  const visiveis = useMemo(() => ({
    atividades: portal?.atividades || [], eventos: portal?.eventos || [], atas: [], compras: [], entregasCompartilhadas: [], estoque: []
  }), [portal]);
  const state = useMemo(() => ({
    ...visiveis, membros: portal?.membros || [], marcos: [], diretoria: { pautas: [] }
  }), [visiveis, portal]);
  const resumoProjeto = useMemo(() => obterResumoProjetoCapitao(state), [state]);

  const activeView = route.view === 'login' ? 'inicio' : route.view;
  const acessoPermitido = podeAcessarRota(currentUser, activeView);
  if (checkingSession) return <LoadingFallback />;

  if (!currentUser || route.view === 'login' || route.inviteToken) {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense fallback={<div className="p-8"><LoadingFallback /></div>}>
          <LoginView
            inviteToken={route.inviteToken}
            sessionError={sessionError}
            onServerLogin={async (email, senha) => enterWorkspace(await apiLogin(email, senha))}
            onAcceptInvite={async (token, senha) => enterWorkspace(await apiAcceptInvite(token, senha))}
          />
        </Suspense>
        <ToastViewport toasts={toasts} onDismiss={dismissToast} />
      </MotionConfig>
    );
  }

  function editActivity(id, patch) {
    const atividade = portal.atividades.find((item) => item.id === id);
    return runServerAction(() => apiPatchAtividade(id, { ...patch, versao: atividade?.versao || 1 }), 'Atividade atualizada.');
  }

  return (
    <MotionConfig reducedMotion="user">
      <Shell activeView={activeView} onNavigate={navigate} currentUser={currentUser} onLogout={handleLogout}>
        <Suspense fallback={<LoadingFallback />}>
          <motion.div
            key={activeView + currentUser.id}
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
                    conflitos={[]}
                    onNavigate={(view) => navigate(view)}
                    onOpenRecord={(view, id) => navigate(view, id)}
                  />
                )}

                {activeView === 'atividades' && (
                  <ActivitiesView
                    currentUser={currentUser}
                    membros={state.membros}
                    visiveis={visiveis}
                    isBusy={isBusy}
                    initialSelectedId={route.recordId}
                    onSelectRecord={(id) => navigate('atividades', id)}
                    onNavigate={navigate}
                    onCreateActivity={(payload) =>
                      runServerAction(() => apiCreateAtividade({ ...payload, prazo: payload.prazo || null }), 'Atividade criada.')
                    }
                    onEditActivity={editActivity}
                    onSaveResult={(id, payload) => runServerAction(() => apiSaveResultado(id, payload), 'Resultado salvo.')}
                    onDeleteActivity={(id) => runServerAction(async () => {
                      await apiDeleteAtividade(id);
                      updateActivities((prev) => prev.filter((item) => item.id !== id));
                    }, 'Atividade excluída.')}
                    onLifecycleAction={(id, payload) => runServerAction(() => apiCicloAtividade(id, payload), 'Atividade atualizada.')}
                    onUpdateStatus={(id, status) => editActivity(id, { status })}
                    onAddChecklistItem={(id, payload) => runServerAction(() => apiAddChecklist(id, typeof payload === 'string' ? { texto: payload } : payload))}
                    onRenameChecklistItem={(id, etapaId, patch) => runServerAction(() => apiPatchChecklist(id, etapaId, patch), 'Etapa atualizada.')}
                    onToggleChecklistItem={(id, etapaId) => {
                      const etapa = portal.atividades.find((item) => item.id === id)?.checklist?.find((item) => item.id === etapaId);
                      return runServerAction(() => apiPatchChecklist(id, etapaId, { concluida: !etapa?.concluida }));
                    }}
                    onRemoveChecklistItem={(id, etapaId) => runServerAction(() => apiDeleteChecklist(id, etapaId))}
                    onAddComment={(id, texto) => runServerAction(() => apiAddComentario(id, texto), 'Comentário adicionado.')}
                    onRemoveComment={(id, comentarioId) => runServerAction(() => apiDeleteComentario(id, comentarioId), 'Comentário excluído.')}
                  />
                )}
                {activeView === 'montagem' && (
                  <AssemblyView atividades={visiveis.atividades} onOpenActivity={(id) => navigate('atividades', id)} />
                )}
                {activeView === 'calendario' && (
                  <CalendarView
                    currentUser={currentUser}
                    membros={state.membros}
                    state={state}
                    visiveis={visiveis}
                    conflitos={[]}
                    initialEventId={route.recordId}
                    onClearInitialEvent={() => navigate('calendario')}
                    onNavigate={navigate}
                  />
                )}
                {activeView === 'membros' && (
                  <MembersView
                    currentUser={currentUser}
                    state={state}
                    isBusy={isBusy}
                    onCreateMember={(payload) => runServerAction(async () => {
                      const res = await apiCreateMembro(payload);
                      if (res?.membro) {
                        updateMembers((prev) => [...prev, res.membro]);
                      }
                      pushToast(
                        res?.convitePath
                          ? 'Membro cadastrado e link de convite gerado.'
                          : 'Membro cadastrado.'
                      );
                      return res;
                    })}
                    onUpdateMember={(id, patch) => runServerAction(async () => {
                      const res = await apiUpdateMembro(id, patch);
                      if (res?.membro) {
                        updateMembers((prev) => prev.map((item) => item.id === id ? res.membro : item));
                      }
                      return res;
                    }, 'Dados do membro atualizados.')}
                    onToggleMemberStatus={(id, ativo) => runServerAction(async () => {
                      const res = await apiUpdateMembro(id, { ativo });
                      if (res?.membro) {
                        updateMembers((prev) => prev.map((item) => item.id === id ? res.membro : item));
                      }
                      return res;
                    }, ativo ? 'Conta reativada.' : 'Conta desativada.')}
                    onDeleteMember={(id) => runServerAction(async () => {
                      await apiDeleteMembro(id);
                      updateMembers((prev) => prev.filter((item) => item.id !== id));
                      try {
                        const result = await apiListAtividades();
                        if (Array.isArray(result?.atividades)) updateActivities(() => result.atividades);
                      } catch {
                        // Recarga opcional de responsáveis vinculados.
                      }
                    }, 'Membro excluído.')}
                    onGenerateInvite={(id) => runServerAction(() => apiCreateInvite(id), 'Link de convite gerado.')}
                  />
                )}
                {activeView === 'projeto' && (
                  <ProjectView currentUser={currentUser} state={state} resumoProjeto={resumoProjeto}
                    isBusy={isBusy} onNavigate={navigate} onEditActivity={editActivity}
                  />
                )}
                {MODULOS_PENDENTES[activeView] && (
                  <Card className="space-y-2">
                    <h1 className="text-xl font-semibold text-slate-900">{MODULOS_PENDENTES[activeView]}</h1>
                    <p className="text-sm text-slate-600">Este módulo aguarda integração com o servidor.</p>
                  </Card>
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
