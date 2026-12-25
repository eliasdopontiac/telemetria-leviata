import React, { useState } from 'react';
import { LockKey, ShieldCheck, WarningCircle } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';

export default function LoginModal() {
  const { isLoginModalOpen, setIsLoginModalOpen, loginTech } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    const res = loginTech(password);
    if (!res.success) {
      setError(res.error);
    } else {
      setPassword('');
    }
  };

  return (
    <Dialog open={isLoginModalOpen} onOpenChange={setIsLoginModalOpen}>
      <DialogContent className="max-w-[380px]">
        <DialogHeader>
          <DialogTitle>
            <ShieldCheck size={20} color="#00e5ff" weight="duotone" />
            <span>Acesso Equipe Técnica</span>
          </DialogTitle>
          <DialogDescription>
            Insira a senha de operador para liberar os controles de hardware, porta serial, cronômetro e sessões.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-3 flex flex-col gap-3.5">
          <div className="flex flex-col gap-1.5">
            <label className="font-mono text-[11px] text-slate-400">SENHA DE EQUIPE:</label>
            <div className="relative flex items-center">
              <input
                type="password"
                placeholder="Senha de acesso..."
                value={password}
                autoFocus
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-black/30 py-2 pl-9 pr-3 font-mono text-xs text-white"
              />
              <LockKey size={16} className="pointer-events-none absolute left-2.5 text-slate-400" />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-1.5 rounded-md bg-rose-500/15 p-2 font-mono text-[11px] text-rose-400">
              <WarningCircle size={14} />
              <span>{error}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn active:scale-[0.97]" onClick={() => setIsLoginModalOpen(false)}>
              Cancelar
            </button>
            <button
              type="submit"
              className="btn btn-primary bg-[#00e5ff] font-bold text-black active:scale-[0.97]"
            >
              Desbloquear
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
