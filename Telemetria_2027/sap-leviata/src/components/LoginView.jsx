import React, { useState } from 'react';
import { AlertCircle, ArrowRight, KeyRound, Lock, Mail } from 'lucide-react';
import leviataLogo from '../assets/logo-leviata-white.png';
import { Button, Card, INPUT_CLASS, LABEL_CLASS } from './Ui';

export function LoginView({
  sessionError = '',
  inviteToken = null,
  onServerLogin,
  onAcceptInvite
}) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [erro, setErro] = useState(sessionError);

  async function handleServerSubmit(e) {
    e.preventDefault();
    setErro('');
    setSubmitting(true);
    try {
      await onServerLogin(email.trim(), senha);
    } catch (err) {
      setErro(err?.message || 'Não foi possível entrar. Verifique seu e-mail e senha.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleInviteSubmit(e) {
    e.preventDefault();
    setErro('');
    if (novaSenha.length < 8) {
      setErro('A senha precisa ter pelo menos 8 caracteres.');
      return;
    }
    if (novaSenha !== confirmarSenha) {
      setErro('As senhas digitadas não coincidem.');
      return;
    }
    setSubmitting(true);
    try {
      await onAcceptInvite(inviteToken, novaSenha);
    } catch (err) {
      setErro(err?.message || 'Não foi possível ativar o convite.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F7FC] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-5 gap-6 items-stretch">
        <div className="lg:col-span-2 portal-banner p-7 flex flex-col justify-between gap-8">
          <div className="relative flex items-center gap-3">
            <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/15 backdrop-blur-xs">
              <img src={leviataLogo} alt="" className="size-8 object-contain" />
            </div>
            <div>
              <p className="text-lg font-extrabold tracking-tight">Portal Leviatã</p>
              <p className="text-[11px] font-medium text-blue-100">Equipe Leviatã · UEA / EST</p>
            </div>
          </div>

          <div className="relative space-y-2">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
              {inviteToken
                ? 'Ativar seu acesso individual'
                : 'Acesso individual ao portal interno'}
            </h1>
            <p className="text-sm text-blue-100/90 leading-relaxed">
              {inviteToken
                ? 'Defina sua senha pessoal para concluir o convite e acessar o banco real do portal.'
                : 'As permissões de setor, subsetor e cargo são aplicadas automaticamente pelo servidor.'}
            </p>
          </div>
        </div>

        <Card className="lg:col-span-3 p-6 sm:p-8 space-y-6">
          {inviteToken ? (
            <>
              <div>
                <h2 className="text-xl font-bold text-slate-900">Ativar convite e definir senha</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Link único válido por 72h. Use uma senha forte com pelo menos 8 caracteres.
                </p>
              </div>

              <form onSubmit={handleInviteSubmit} className="space-y-4">
                <div>
                  <label htmlFor="invite-password" className={LABEL_CLASS}>Nova senha</label>
                  <div className="relative">
                    <KeyRound className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input id="invite-password"
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      className={`${INPUT_CLASS} pl-9`}
                      placeholder="Mínimo de 8 caracteres"
                      value={novaSenha}
                      onChange={(e) => {
                        setNovaSenha(e.target.value);
                        if (erro) setErro('');
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="invite-confirm-password" className={LABEL_CLASS}>Confirmar senha</label>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input id="invite-confirm-password"
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      className={`${INPUT_CLASS} pl-9`}
                      placeholder="Repita sua senha"
                      value={confirmarSenha}
                      onChange={(e) => {
                        setConfirmarSenha(e.target.value);
                        if (erro) setErro('');
                      }}
                    />
                  </div>
                </div>

                {erro && (
                  <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{erro}</span>
                  </div>
                )}

                <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
                  {submitting ? 'Ativando...' : 'Definir senha e entrar'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </form>
            </>
          ) : (
            <>
              <div>
                <h2 className="text-xl font-bold text-slate-900">Entrar no Portal Leviatã</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Acesso real com e-mail e senha cadastrados por convite no banco da equipe.
                </p>
              </div>

              <form onSubmit={handleServerSubmit} className="space-y-4">
                <div>
                  <label htmlFor="login-email" className={LABEL_CLASS}>E-mail</label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input id="login-email"
                      type="email"
                      required
                      autoComplete="email"
                      className={`${INPUT_CLASS} pl-9`}
                      placeholder="seu.email@dominio.com"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (erro) setErro('');
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="login-password" className={LABEL_CLASS}>Senha</label>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input id="login-password"
                      type="password"
                      required
                      autoComplete="current-password"
                      className={`${INPUT_CLASS} pl-9`}
                      value={senha}
                      onChange={(e) => {
                        setSenha(e.target.value);
                        if (erro) setErro('');
                      }}
                    />
                  </div>
                </div>

                {erro && (
                  <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{erro}</span>
                  </div>
                )}

                <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
                  {submitting ? 'Entrando...' : 'Acessar portal'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </form>

            </>
          )}
        </Card>
      </div>
    </div>
  );
}
