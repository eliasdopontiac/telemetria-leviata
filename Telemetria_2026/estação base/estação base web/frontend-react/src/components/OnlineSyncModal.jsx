import React, { useState, useEffect } from 'react';
import { CloudArrowUp, CheckCircle, WarningCircle } from '@phosphor-icons/react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';

export default function OnlineSyncModal({ isOpen, onClose }) {
  const [url, setUrl] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [msg, setMsg] = useState('');

  const carregarConfig = async () => {
    try {
      const res = await fetch('/api/config-online');
      if (res.ok) {
        const data = await res.json();
        setUrl(data.url_servidor_online || '');
      }
    } catch (_) {}
  };

  useEffect(() => {
    if (isOpen) {
      carregarConfig();
      setMsg('');
    }
  }, [isOpen]);

  const handleSalvar = async (e) => {
    e.preventDefault();
    setSalvando(true);
    setMsg('');
    try {
      const res = await fetch('/api/config-online', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url_servidor_online: url.trim() })
      });
      if (res.ok) {
        setMsg('URL atualizada com sucesso! A fila sincronizará automaticamente.');
      } else {
        setMsg('Erro ao salvar configuração.');
      }
    } catch (_) {
      setMsg('Falha de conexão com backend local.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-[460px]">
        <DialogHeader>
          <DialogTitle>
            <CloudArrowUp size={20} color="#00e5ff" weight="duotone" />
            <span>Sincronização Online (Uplink)</span>
          </DialogTitle>
          <DialogDescription>
            Cole aqui a URL pública gerada no <strong>Computador A</strong> (ex: link do Cloudflare). Os pacotes serão enviados em tempo real e a fila pendente será sincronizada.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSalvar} className="mt-3 flex flex-col gap-3.5">
          <div className="flex flex-col gap-1.5">
            <label className="font-mono text-[11px] text-slate-400">URL DO SERVIDOR ONLINE:</label>
            <input
              type="text"
              placeholder="https://exemplo.trycloudflare.com"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-black/30 px-3 py-2 font-mono text-xs text-white"
            />
          </div>

          {msg && (
            <div
              className={`flex items-center gap-1.5 rounded-md p-2 font-mono text-[11px] ${
                msg.includes('sucesso') ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
              }`}
            >
              {msg.includes('sucesso') ? <CheckCircle size={14} /> : <WarningCircle size={14} />}
              <span>{msg}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn active:scale-[0.97]" onClick={onClose}>Fechar</button>
            <button
              type="submit"
              disabled={salvando}
              className="btn btn-primary bg-[#00e5ff] font-bold text-black active:scale-[0.97]"
            >
              {salvando ? 'Salvando...' : 'Aplicar URL'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
