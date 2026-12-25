import React, { useState, useEffect } from 'react';
import { FolderSimple, Plus, DownloadSimple, Trash, CheckCircle } from '@phosphor-icons/react';
import { fetchSessoes, criarSessao, setSessaoAtiva, deletarSessao, getDownloadCsvUrl } from '../services/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';

export default function SessionModal({ isOpen, onClose, sessaoAtiva, onSessaoChanged }) {
  const [sessoes, setSessoes] = useState([]);
  const [novoNome, setNovoNome] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      setSessoes((await fetchSessoes()) || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) load();
  }, [isOpen]);

  const criar = async (e) => {
    e.preventDefault();
    if (!novoNome.trim()) return;
    setLoading(true);
    try {
      const n = await criarSessao(novoNome.trim());
      setNovoNome('');
      await load();
      onSessaoChanged(n);
    } catch (er) {
      setError(er.message);
    } finally {
      setLoading(false);
    }
  };

  const selecionar = async (id) => {
    setLoading(true);
    try {
      onSessaoChanged(await setSessaoAtiva(id));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const deletar = async (id, nome) => {
    if (!window.confirm(`Excluir "${nome}"?`)) return;
    setLoading(true);
    try {
      await deletarSessao(id);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-[560px]">
        <DialogHeader>
          <DialogTitle>
            <FolderSimple size={18} weight="duotone" color="#00f2fe" />
            <span>Sessões de Telemetria</span>
          </DialogTitle>
        </DialogHeader>

        <div className="mt-3 space-y-3">
          <form onSubmit={criar} className="flex gap-2">
            <input
              type="text"
              placeholder="Nome da nova sessão..."
              value={novoNome}
              onChange={(e) => setNovoNome(e.target.value)}
              className="flex-1 rounded-lg border border-white/10 bg-[#070a11] px-2.5 py-1.5 text-xs text-slate-100"
            />
            <button type="submit" className="btn btn-accent text-[11px] active:scale-[0.97]" disabled={loading || !novoNome.trim()}>
              <Plus size={14} weight="bold" />
              Criar
            </button>
          </form>

          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-[11px] text-rose-300">
              {error}
            </div>
          )}

          <div className="flex max-h-72 flex-col gap-1.5 overflow-y-auto">
            {sessoes.length === 0 ? (
              <p className="p-4 text-center text-[11px] text-slate-400">Nenhuma sessão.</p>
            ) : (
              sessoes.map((s) => {
                const isAtiva = sessaoAtiva?.id === s.id;
                return (
                  <div
                    key={s.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 ${
                      isAtiva ? 'border-cyan-400/40 bg-cyan-400/5' : 'border-white/5 bg-slate-900/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <strong className="truncate text-xs">{s.nome}</strong>
                        {isAtiva && (
                          <span className="rounded-md border border-cyan-400/30 bg-cyan-400/15 px-1.5 py-0.5 text-[9px] font-extrabold text-[#00f2fe]">
                            ATIVA
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                        {new Date(s.criado_em).toLocaleString('pt-BR')}
                      </span>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      {!isAtiva && (
                        <button className="btn px-2 py-1 text-[10px] active:scale-[0.97]" onClick={() => selecionar(s.id)} disabled={loading}>
                          <CheckCircle size={12} weight="duotone" color="#00f2fe" />
                          Ativar
                        </button>
                      )}
                      <a className="btn px-2 py-1 text-[10px] active:scale-[0.97]" href={getDownloadCsvUrl(s.id)} download>
                        <DownloadSimple size={12} weight="duotone" color="#ffb703" />
                        CSV
                      </a>
                      <button
                        onClick={() => deletar(s.id, s.nome)}
                        aria-label={`Excluir sessão ${s.nome}`}
                        className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-rose-400 active:scale-95"
                      >
                        <Trash size={14} weight="duotone" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="flex justify-end border-t border-slate-800 pt-3">
            <button className="btn active:scale-[0.97]" onClick={onClose}>Fechar</button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
