import React, { useState, useEffect, useRef } from 'react';
import { Cpu, ArrowsClockwise, CheckCircle, WarningCircle, TerminalWindow } from '@phosphor-icons/react';
import { fetchPortasSeriais, conectarSerial, desconectarSerial } from '../services/api';
import { socket } from '../services/socket';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';

export default function SerialModal({ isOpen, onClose, serialStatus }) {
  const [portas, setPortas] = useState([]);
  const [selectedPort, setSelectedPort] = useState('');
  const [baudRate, setBaudRate] = useState('115200');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [logs, setLogs] = useState([]);
  const logEndRef = useRef(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const r = await fetchPortasSeriais();
      setPortas(r.portas || []);
      if (r.portas?.length && !selectedPort) setSelectedPort(r.portas[0].path);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) load();
  }, [isOpen]);

  useEffect(() => {
    const handleLog = (logItem) => {
      setLogs((prev) => [...prev.slice(-30), logItem]);
    };
    socket.on('serial_log', handleLog);
    return () => {
      socket.off('serial_log', handleLog);
    };
  }, []);

  useEffect(() => {
    if (logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs]);

  const connect = async () => {
    if (!selectedPort) {
      setError('Selecione uma porta.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await conectarSerial(selectedPort, baudRate);
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const disconnect = async () => {
    setLoading(true);
    try {
      await desconectarSerial();
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            <Cpu size={18} weight="duotone" color="#ffb703" />
            <span>Porta Serial (LoRa USB)</span>
          </DialogTitle>
        </DialogHeader>

        <div className="mt-3 space-y-3">
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-950/60 p-2.5 text-[11px]">
            <span className="text-slate-400">
              Status:{' '}
              <strong className={serialStatus?.status === 'connected' ? 'text-emerald-400' : 'text-rose-400'}>
                {serialStatus?.status === 'connected' ? `Conectado em ${serialStatus.port}` : 'Desconectado'}
              </strong>
            </span>
            {serialStatus?.status === 'connected' && (
              <button className="btn btn-danger-fill text-[10px] px-2 py-1" onClick={disconnect} disabled={loading}>
                Desconectar
              </button>
            )}
          </div>

          {error && (
            <div className="flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-[11px] text-rose-300">
              <WarningCircle size={14} weight="fill" className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-[11px] font-bold text-slate-400">Porta COM / USB:</label>
              <button className="btn text-[10px] px-2 py-0.5" onClick={load} disabled={loading}>
                <ArrowsClockwise size={11} weight="bold" className={loading ? 'animate-spin' : ''} />
                Atualizar
              </button>
            </div>
            <select
              value={selectedPort}
              onChange={(e) => setSelectedPort(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-[#070a11] p-2 font-mono text-xs text-slate-100"
            >
              {portas.length === 0 ? (
                <option value="">Nenhuma porta encontrada</option>
              ) : (
                portas.map((p) => (
                  <option key={p.path} value={p.path}>
                    {p.path} - {p.friendlyName || p.manufacturer}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-400">Baud Rate:</label>
            <select
              value={baudRate}
              onChange={(e) => setBaudRate(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-[#070a11] p-2 font-mono text-xs text-slate-100"
            >
              <option value="115200">115200 (Padrão Heltec LoRa)</option>
              <option value="9600">9600</option>
              <option value="57600">57600</option>
            </select>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                <TerminalWindow size={13} weight="bold" color="#38bdf8" />
                Monitor Serial (Últimas Leituras):
              </span>
              {logs.length > 0 && (
                <button type="button" onClick={() => setLogs([])} className="text-[10px] text-slate-400 hover:text-slate-200">
                  Limpar
                </button>
              )}
            </div>
            <div className="h-24 overflow-y-auto rounded-lg border border-white/10 bg-[#040711] p-2 font-mono text-[10px] text-slate-400">
              {logs.length === 0 ? (
                <span className="italic text-slate-600">
                  {serialStatus?.status === 'connected' ? 'Porta aberta. Aguardando pacotes do rádio...' : 'Conecte a porta serial para ver os dados brutos.'}
                </span>
              ) : (
                logs.map((l, idx) => (
                  <div
                    key={idx}
                    className={`mb-0.5 break-all ${l.type === 'warning' ? 'text-amber-400' : l.type === 'info' ? 'text-sky-400' : 'text-slate-300'}`}
                  >
                    {typeof l === 'string' ? l : l.text}
                  </div>
                ))
              )}
              <div ref={logEndRef} />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-800 pt-3">
            <button className="btn active:scale-[0.97]" onClick={onClose}>Cancelar</button>
            <button className="btn btn-accent active:scale-[0.97]" onClick={connect} disabled={loading || !portas.length}>
              <CheckCircle size={14} weight="duotone" />
              Conectar
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
