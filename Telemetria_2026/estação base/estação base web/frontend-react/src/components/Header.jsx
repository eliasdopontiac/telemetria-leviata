import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  FolderSimple, Cpu, WifiHigh, WifiSlash, DownloadSimple,
  ChartLineUp, SquaresFour, SpeakerHigh, SpeakerSlash,
  FilePdf, FileXls, CaretDown, CloudArrowUp, LockKey, LockKeyOpen
} from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import LeviataLogo from './LeviataLogo';
import { getDownloadCsvUrl } from '../services/api';
import WebSerialWidget from './WebSerialWidget';
import audioAlerts from '../services/audioAlerts';
import { exportarRelatorioPDF, exportarPlanilhaExcel } from '../services/exportService';

export default function Header({
  isConnected, sessaoAtiva, serialStatus, lastUpdated, history,
  onOpenSessionModal, onOpenSerialModal, onWebSerialData, onOpenOnlineSyncModal
}) {
  const { isTech, logout, setIsLoginModalOpen } = useAuth();
  const [isMuted, setIsMuted] = useState(audioAlerts.isMuted());
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const toggleSound = () => {
    const muted = audioAlerts.toggleMute();
    setIsMuted(muted);
  };

  const handleExportPDF = async () => {
    try {
      setIsExporting(true);
      setIsExportOpen(false);
      audioAlerts.playInfo();
      await exportarRelatorioPDF(sessaoAtiva, history || []);
    } catch (e) {
      console.error('Erro ao gerar PDF:', e);
      alert('Erro ao gerar relatório PDF: ' + e.message);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportExcel = async () => {
    try {
      setIsExporting(true);
      setIsExportOpen(false);
      audioAlerts.playInfo();
      await exportarPlanilhaExcel(sessaoAtiva, history || []);
    } catch (e) {
      console.error('Erro ao gerar Excel:', e);
      alert('Erro ao exportar planilha Excel: ' + e.message);
    } finally {
      setIsExporting(false);
    }
  };

  const serialConnected = serialStatus?.status === 'connected';

  return (
    <header className="app-header">
      <div className="header-brand">
        <LeviataLogo height={34} />
        <div style={{ borderLeft: '1px solid var(--border-glass)', paddingLeft: 10 }}>
          <p style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--primary)', letterSpacing: '0.12em', fontWeight: 700, lineHeight: 1.2 }}>
            TELEMETRIA 2026
          </p>
          <p style={{ fontSize: 10.5, color: 'var(--text-muted)', fontWeight: 500, maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.2 }}>
            {sessaoAtiva?.nome || 'Estação Base'}
          </p>
        </div>
      </div>

      <div className="header-controls">
        {/* Navegação entre Páginas */}
        <nav aria-label="Navegação principal" className="header-nav">
          <NavLink to="/" className={({ isActive }) => `btn ${isActive ? 'btn-active' : ''}`} style={{ border: 'none', padding: '5px 11px' }}>
            <SquaresFour size={14} weight="duotone" /> Visão Geral
          </NavLink>
          <NavLink to="/analytics" className={({ isActive }) => `btn ${isActive ? 'btn-active' : ''}`} style={{ border: 'none', padding: '5px 11px' }}>
            <ChartLineUp size={14} weight="duotone" /> Gráficos
          </NavLink>
        </nav>

        {/* Gerenciamento de Sessão (Equipe Técnica) */}
        {isTech && (
          <button type="button" className="btn" onClick={onOpenSessionModal} title="Gerenciar Sessões">
            <FolderSimple size={14} weight="duotone" color="var(--primary)" />
            <span style={{ maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {sessaoAtiva?.nome || 'Nenhuma Sessão'}
            </span>
          </button>
        )}

        {/* Menu Dropdown de Exportação (PDF / Excel / CSV) */}
        <div className="relative inline-block text-left">
          <button
            type="button"
            className={`btn ${isExportOpen ? 'btn-active' : ''}`}
            onClick={() => setIsExportOpen(!isExportOpen)}
            aria-expanded={isExportOpen}
            aria-haspopup="menu"
            title="Exportar Dados da Sessão"
          >
            <DownloadSimple size={14} weight="duotone" />
            <span>Exportar</span>
            <CaretDown size={10} />
          </button>

          {isExportOpen && (
            <div
              role="menu"
              className="export-dropdown absolute right-0 mt-1.5 w-52 rounded-md border z-50 py-1 text-xs"
              style={{
                background: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                boxShadow: '0 16px 40px rgba(2, 6, 18, 0.85)',
                fontFamily: 'var(--font-sans)',
              }}
            >
              <button
                type="button"
                role="menuitem"
                onClick={handleExportPDF}
                disabled={isExporting}
                className="w-full text-left px-3 py-2 flex items-center gap-2 text-slate-200 hover:bg-[#0b1a36] hover:text-white transition-colors disabled:opacity-50"
              >
                <FilePdf size={16} weight="duotone" color="#ef4444" />
                <span>Relatório PDF</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={handleExportExcel}
                disabled={isExporting}
                className="w-full text-left px-3 py-2 flex items-center gap-2 text-slate-200 hover:bg-[#0b1a36] hover:text-white transition-colors disabled:opacity-50"
              >
                <FileXls size={16} weight="duotone" color="#22c55e" />
                <span>Planilha Excel (.xlsx)</span>
              </button>
              {sessaoAtiva && (
                <a
                  role="menuitem"
                  href={getDownloadCsvUrl(sessaoAtiva.id)}
                  download
                  onClick={() => setIsExportOpen(false)}
                  className="w-full text-left px-3 py-2 flex items-center gap-2 text-slate-200 hover:bg-[#0b1a36] hover:text-white transition-colors"
                >
                  <DownloadSimple size={16} weight="duotone" color="#f59e0b" />
                  <span>Arquivo CSV Bruto</span>
                </a>
              )}
            </div>
          )}
        </div>

        {/* Controles de Hardware exclusivos da Equipe Técnica */}
        {isTech ? (
          <>
            <button
              type="button"
              className="btn"
              onClick={onOpenSerialModal}
              title="Porta Serial USB via Backend"
              style={serialConnected ? { borderColor: 'rgba(34,197,94,0.45)', background: 'rgba(34,197,94,0.08)' } : undefined}
            >
              <Cpu size={14} weight="duotone" color={serialConnected ? '#4ade80' : 'var(--text-muted)'} />
              <span>{serialConnected ? `LoRa (${serialStatus.port})` : 'Serial Server'}</span>
              <span className={`led ${serialConnected ? 'led-green' : 'led-red'}`} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="btn"
              onClick={onOpenOnlineSyncModal}
              title="Configurar Sincronização com Servidor Online (Computador A)"
            >
              <CloudArrowUp size={14} weight="duotone" color="var(--primary)" />
              <span>Online Sync</span>
            </button>

            <WebSerialWidget onDataReceived={onWebSerialData} />

            <button
              type="button"
              className="btn"
              onClick={logout}
              title="Bloquear painel (Voltar para Modo Espectador)"
              style={{ borderColor: 'rgba(63,176,254,0.35)', color: 'var(--primary)' }}
            >
              <LockKeyOpen size={14} weight="bold" />
              <span>Técnico</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            className="btn"
            onClick={() => setIsLoginModalOpen(true)}
            title="Acesso da Equipe Técnica (Liberar Controles)"
            style={{ borderColor: 'rgba(63,176,254,0.35)', color: 'var(--text-secondary)' }}
          >
            <LockKey size={14} weight="duotone" color="var(--primary)" />
            <span>Entrar como Equipe</span>
          </button>
        )}

        {/* Botão de Som / Alertas Sonoros */}
        <button
          type="button"
          className="btn"
          onClick={toggleSound}
          aria-pressed={!isMuted}
          title={isMuted ? 'Sons desativados (clique para ativar)' : 'Sons de alerta ativos (clique para silenciar)'}
          style={isMuted
            ? { color: 'var(--text-dim)' }
            : { borderColor: 'rgba(63,176,254,0.4)', background: 'rgba(63,176,254,0.1)', color: 'var(--primary)' }
          }
        >
          {isMuted ? <SpeakerSlash size={14} weight="bold" /> : <SpeakerHigh size={14} weight="bold" />}
          <span>{isMuted ? 'Mudo' : 'Som On'}</span>
        </button>
      </div>

      <div className="header-meta">
        {lastUpdated && (
          <span className="header-timestamp" title="Horário da última atualização recebida">
            {lastUpdated}
          </span>
        )}
        <div
          className={`header-status ${isConnected ? 'header-status-online' : 'header-status-offline'}`}
          role="status"
          aria-live="polite"
        >
          {isConnected ? (
            <>
              <WifiHigh size={14} weight="bold" aria-hidden="true" />
              <span>ONLINE</span>
              <span className="led led-green" aria-hidden="true" />
            </>
          ) : (
            <>
              <WifiSlash size={14} weight="bold" aria-hidden="true" />
              <span>OFFLINE</span>
              <span className="led led-red" aria-hidden="true" />
            </>
          )}
        </div>
      </div>
    </header>
  );
}
