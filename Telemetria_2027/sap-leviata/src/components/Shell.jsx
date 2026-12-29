import React, { useState } from 'react';
import { Bell, Check, ChevronDown, LogOut, Menu, RotateCcw, UserCheck, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { cn, formatDateShort } from '../lib/cn';
import { isCapitao, isDiretoria } from '../lib/permissions';
import leviataLogo from '../assets/logo-leviata-white.png';

function buildNavItems(user) {
  const base = [
    { id: 'inicio', label: 'Início' },
    { id: 'atividades', label: 'Atividades' },
    { id: 'calendario', label: 'Calendário' },
    { id: 'atas', label: 'Atas' },
    { id: 'compras', label: 'Compras' },
    { id: 'estoque', label: 'Estoque' }
  ];
  if (isDiretoria(user)) {
    base.push({ id: 'membros', label: 'Membros' });
    base.push({ id: 'diretoria', label: 'Diretoria' });
  }
  if (isCapitao(user)) {
    base.push({ id: 'projeto', label: 'Visão do Projeto' });
  }
  return base;
}

function LeviataLogo() {
  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#024ED7] shadow-sm">
        <img src={leviataLogo} alt="" className="size-8 object-contain" />
      </div>
      <div className="leading-tight">
        <p className="text-base font-extrabold tracking-tight text-slate-900">SAP Leviatã</p>
        <p className="mt-0.5 text-[10px] font-semibold text-slate-600">
          UEA · Protótipo
        </p>
      </div>
    </div>
  );
}

export function Shell({
  activeView,
  onNavigate,
  currentUser,
  users,
  onSwitchUser,
  onLogout,
  onResetDemo,
  avisos = [],
  onMarkAlertsRead,
  onClickAlert,
  children
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = buildNavItems(currentUser);
  const naoLidos = avisos.filter((a) => !a.lido).length;

  return (
    <div className="min-h-screen bg-[#F4F7FC] text-slate-900 flex flex-col">
      <header className="no-print sticky top-0 z-40 border-b border-blue-100 bg-white/95 shadow-sm backdrop-blur-sm">
        <div className="mx-auto flex h-[4.5rem] max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => onNavigate(isCapitao(currentUser) ? 'projeto' : 'inicio')}
            className="shrink-0 text-left cursor-pointer"
          >
            <LeviataLogo />
          </button>

          <nav className="hidden xl:flex items-center gap-0.5" aria-label="Navegação principal">
            {navItems.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onNavigate(item.id)}
                  className={cn(
                    'relative rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap',
                    active
                      ? 'text-[#024ED7] bg-[#024ED7]/7'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                  )}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="nav-active-underline"
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-[#024ED7]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {/* Sino de avisos */}
            <div className="sm:relative">
              <button
                type="button"
                onClick={() => {
                  setAlertsOpen((v) => !v);
                  setProfileOpen(false);
                }}
                aria-label="Avisos"
                className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                {naoLidos > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF6705] px-1 font-mono-tech text-[9px] font-bold text-white">
                    {naoLidos}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {alertsOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setAlertsOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      transition={{ duration: 0.14 }}
                      className="absolute inset-x-4 top-full z-20 mt-2 rounded-xl border border-slate-200 bg-white p-3 shadow-xl sm:inset-x-auto sm:right-0 sm:w-80"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <p className="text-xs font-semibold text-slate-900">Avisos</p>
                        {naoLidos > 0 && (
                          <button
                            type="button"
                            onClick={() => onMarkAlertsRead?.()}
                            className="text-[11px] font-medium text-[#024ED7] hover:underline cursor-pointer"
                          >
                            Marcar lidos
                          </button>
                        )}
                      </div>
                      <div className="mt-2 space-y-2 max-h-72 overflow-y-auto">
                        {avisos.length === 0 ? (
                          <p className="py-4 text-center text-xs text-slate-400">
                            Você não tem avisos.
                          </p>
                        ) : (
                          avisos.map((av) => (
                            <button
                              key={av.id}
                              type="button"
                              onClick={() => {
                                onClickAlert?.(av);
                                setAlertsOpen(false);
                              }}
                              className={cn(
                                'w-full text-left rounded-lg border p-2.5 text-xs transition-colors cursor-pointer hover:border-[#024ED7]/40',
                                av.lido
                                  ? 'border-slate-100 bg-slate-50/60'
                                  : 'border-blue-200 bg-blue-50/50'
                              )}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-slate-900 truncate">
                                  {av.titulo}
                                </span>
                                <span className="font-mono-tech text-[10px] text-slate-400 shrink-0">
                                  {formatDateShort(av.data)}
                                </span>
                              </div>
                              <p className="mt-1 text-[11px] text-slate-600">{av.detalhe}</p>
                            </button>
                          ))
                        )}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            <div className="relative hidden xl:block">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-left hover:border-slate-300 transition-colors cursor-pointer"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#024ED7]/10 text-xs font-bold text-[#024ED7]">
                  {currentUser.iniciais}
                </div>
                <div className="leading-tight max-w-[240px]">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {currentUser.nome}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {currentUser.setor} › {currentUser.subsetor} · {currentUser.cargo}
                  </p>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setProfileOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      transition={{ duration: 0.14 }}
                      className="absolute right-0 mt-2 z-20 w-[330px] rounded-xl border border-slate-200 bg-white p-2 shadow-xl"
                    >
                      <div className="px-2.5 py-2 border-b border-slate-100">
                        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          <UserCheck className="h-3.5 w-3.5" />
                          Simular conta (dados fictícios)
                        </p>
                      </div>
                      <div className="mt-1 space-y-0.5 max-h-80 overflow-y-auto">
                        {users.filter((u) => u.ativo !== false).map((u) => {
                          const selected = u.id === currentUser.id;
                          return (
                            <button
                              key={u.id}
                              type="button"
                              onClick={() => {
                                onSwitchUser(u.id);
                                setProfileOpen(false);
                              }}
                              className={cn(
                                'w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer',
                                selected ? 'bg-[#024ED7]/8' : 'hover:bg-slate-50'
                              )}
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-900 truncate">
                                  {u.nome}{' '}
                                  <span className="font-normal text-[#024ED7]">· {u.cargo}</span>
                                </p>
                                <p className="text-[11px] text-slate-500 truncate">
                                  {u.setor} › {u.subsetor}
                                </p>
                              </div>
                              {selected && <Check className="h-4 w-4 text-[#024ED7] shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                      <div className="mt-2 border-t border-slate-100 pt-2 space-y-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            onResetDemo();
                            setProfileOpen(false);
                          }}
                          className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Restaurar dados de demonstração
                        </button>
                        {onLogout && (
                          <button
                            type="button"
                            onClick={() => {
                              onLogout();
                              setProfileOpen(false);
                            }}
                            className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <LogOut className="h-3.5 w-3.5" />
                            Sair (tela de login)
                          </button>
                        )}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
              className="xl:hidden inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              Menu
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18 }}
              className="xl:hidden overflow-hidden border-t border-slate-200 bg-white"
            >
              <div className="px-4 py-3 space-y-3">
                <div className="flex flex-col gap-1">
                  {navItems.map((item) => {
                    const active = activeView === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onNavigate(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={cn(
                          'w-full rounded-lg px-3 py-2 text-left text-sm font-medium cursor-pointer',
                          active
                            ? 'bg-[#024ED7]/10 text-[#024ED7]'
                            : 'text-slate-700 hover:bg-slate-50'
                        )}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                <div className="border-t border-slate-100 pt-3 space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Perfil ativo (demo)
                  </p>
                  <select
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800"
                    value={currentUser.id}
                    onChange={(e) => {
                      onSwitchUser(e.target.value);
                      setMobileMenuOpen(false);
                    }}
                  >
                    {users.filter((u) => u.ativo !== false).map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.nome} ({u.cargo}) — {u.setor} › {u.subsetor}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onResetDemo();
                        setMobileMenuOpen(false);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restaurar demo
                    </button>
                    {onLogout && (
                      <button
                        type="button"
                        onClick={() => {
                          onLogout();
                          setMobileMenuOpen(false);
                        }}
                        className="inline-flex items-center gap-1.5 text-xs text-red-600 hover:text-red-700 cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sair
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1 w-full">
        <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">{children}</div>
      </main>
    </div>
  );
}
