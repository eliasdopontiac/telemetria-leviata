import React from 'react';
import { TEAM_INFO } from '../data/leviataData';

/**
 * Sticky Reveal Footer (padrão Agency):
 * fica fixo atrás da última seção e é revelado quando o conteúdo principal sobe.
 */
export function StickyFooter({ onNavigate }) {
  const handleLink = (e, href) => {
    if (onNavigate) {
      e.preventDefault();
      onNavigate(href);
    }
  };

  return (
    <footer className="relative z-0 flex min-h-[340px] flex-col justify-between border-t border-white/[0.085] bg-[#020712] px-6 pb-6 pt-12 md:sticky md:bottom-0 md:min-h-[420px] md:px-10 md:pt-16">
      <div className="mx-auto flex w-full max-w-[1360px] flex-col justify-between gap-10 md:flex-row">
        <div className="flex items-start gap-5">
          <img
            src="/logo-leviata-white.png"
            alt="Emblema Equipe Leviatã"
            className="h-20 w-auto shrink-0 opacity-90 md:h-24"
            draggable={false}
          />
          <div>
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-zinc-500">
              {TEAM_INFO.institutionFull}
            </p>
            <p className="mt-2 text-sm text-zinc-400">
              {TEAM_INFO.city} · Projeto ativo desde 2015
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-10 text-sm">
          <div className="flex flex-col gap-2">
            <span className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-zinc-500">
              Navegação
            </span>
            <a href="#projeto" onClick={(e) => handleLink(e, '#projeto')} className="text-zinc-300 hover:text-white">O Projeto</a>
            <a href="#setores" onClick={(e) => handleLink(e, '#setores')} className="text-zinc-300 hover:text-white">Setores</a>
            <a href="#historico" onClick={(e) => handleLink(e, '#historico')} className="text-zinc-300 hover:text-white">Histórico DSB</a>
            <a href="#producao" onClick={(e) => handleLink(e, '#producao')} className="text-zinc-300 hover:text-white">Produção Científica</a>
            <a href="#parcerias" onClick={(e) => handleLink(e, '#parcerias')} className="text-zinc-300 hover:text-white">Patrocinadores</a>
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-zinc-500">
              Contato
            </span>
            <a
              href={TEAM_INFO.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="text-zinc-300 hover:text-white"
            >
              Instagram ({TEAM_INFO.instagramHandle}) ↗
            </a>
            <a
              href={TEAM_INFO.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="text-zinc-300 hover:text-white"
            >
              GitHub ({TEAM_INFO.githubLabel}) ↗
            </a>
            <a href="#contato" onClick={(e) => handleLink(e, '#contato')} className="text-zinc-300 hover:text-white">
              Processo Seletivo &amp; Patrocínio
            </a>
          </div>
        </div>
      </div>

      {/* Wordmark monumental sangrando na base */}
      <div className="mx-auto mt-12 w-full max-w-[1360px] overflow-hidden">
        <div
          aria-hidden="true"
          className="select-none text-[clamp(4.5rem,18vw,17rem)] font-extrabold leading-[0.82] tracking-[-0.055em] text-white/[0.06]"
        >
          leviatã
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-4 font-mono-tech text-[10.5px] text-zinc-600">
          <span>EQUIPE LEVIATÃ — UEA / EST</span>
          <span>DESAFIO SOLAR BRASIL · CLASSE CATAMARÃ</span>
        </div>
      </div>
    </footer>
  );
}
