import React, { useState } from 'react';
import { AlertCircle, ArrowRight, Lock, Mail } from 'lucide-react';
import leviataLogo from '../assets/logo-leviata-white.png';
import { Badge, Button, Card, INPUT_CLASS, LABEL_CLASS } from './Ui';

export function LoginView({ users = [], onLogin }) {
  const [email, setEmail] = useState(users.find((u) => u.ativo !== false)?.email || '');
  const [senha, setSenha] = useState('demo2027');
  const [erro, setErro] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    setErro('');
    const normalized = email.trim().toLowerCase();
    const conta = users.find((u) => u.email?.toLowerCase() === normalized);
    if (!conta) {
      setErro('Conta não encontrada. Escolha uma das contas cadastradas ao lado ou confira o e-mail.');
      return;
    }
    if (conta.ativo === false) {
      setErro('Esta conta está desativada. A autoria dos registros anteriores continua preservada.');
      return;
    }
    onLogin(conta.id);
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
              <p className="text-lg font-extrabold tracking-tight">SAP Leviatã</p>
              <p className="text-[11px] font-medium text-blue-100">Equipe Leviatã · UEA / EST</p>
            </div>
          </div>

          <div className="relative space-y-2">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
              Acesso individual ao portal interno
            </h1>
            <p className="text-sm text-blue-100/90 leading-relaxed">
              O sistema aplica automaticamente as permissões de setor, subsetor e cargo após o login.
            </p>
          </div>
        </div>

        <Card className="lg:col-span-3 p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Entrar</h2>
            <p className="mt-1 text-xs text-slate-500">
              Ambiente de demonstração com dados fictícios salvos no navegador.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className={LABEL_CLASS}>E-mail institucional</label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  className={`${INPUT_CLASS} pl-9`}
                  placeholder="nome@leviata.uea.edu.br"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (erro) setErro('');
                  }}
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>Senha (simulação)</label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  className={`${INPUT_CLASS} pl-9`}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                />
              </div>
            </div>

            {erro && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{erro}</span>
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" className="w-full">
              Acessar portal
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="border-t border-slate-100 pt-4 space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Acesso rápido (perfis demo)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-1">
              {users.map((u) => {
                const inativo = u.ativo === false;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      if (inativo) {
                        setEmail(u.email || '');
                        setErro('Esta conta está desativada. A autoria dos registros anteriores continua preservada.');
                        return;
                      }
                      onLogin(u.id);
                    }}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-left hover:border-[#024ED7]/40 hover:bg-blue-50/40 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">{u.nome}</p>
                      <p className="text-[10px] text-slate-500 truncate">
                        {u.setor} · {u.cargo}
                      </p>
                    </div>
                    {inativo ? (
                      <Badge tone="orange">Inativo</Badge>
                    ) : (
                      <Badge tone="sky">{u.cargo}</Badge>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
