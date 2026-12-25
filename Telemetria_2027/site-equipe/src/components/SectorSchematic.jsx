import React, { useCallback, useEffect, useRef } from 'react';
import { animate, createDrawable, stagger } from 'animejs';
import { useReducedMotion } from 'motion/react';
import { VOLANTE_PATHS, VOLANTE_VIEWBOX } from '../data/volantePaths';

/**
 * Desenhos técnicos vetoriais (1px hairline) dedicados a cada setor.
 * - Desktop: vista horizontal ampla (920×180) para Elétrica e Gestão.
 * - Mobile (< 640px): vista vertical dedicada (320×430) para máxima legibilidade.
 * - Mecânica Naval: desenho CAD real do volante (Esboço1.dxf) ampliado no celular.
 * Animados com anime.js `createDrawable` ao entrar/trocar de aba.
 */
export function SectorSchematic({ sectorId, accent = '#3fb0fe' }) {
  const containerRef = useRef(null);
  const reduce = useReducedMotion();

  const playDraw = useCallback(() => {
    if (!containerRef.current || reduce) return;
    // Seleciona apenas os paths do SVG visível (desktop ou mobile)
    const svgs = containerRef.current.querySelectorAll('svg');
    const visibleShapes = [];
    svgs.forEach((svg) => {
      if (svg.offsetParent !== null) {
        visibleShapes.push(...svg.querySelectorAll('.sch-draw'));
      }
    });
    if (!visibleShapes.length) return;

    animate(createDrawable(visibleShapes), {
      id: `Esquema ${sectorId}`,
      draw: ['0 0', '0 1'],
      ease: 'inOutQuad',
      duration: sectorId === 'mecanica-naval' ? 1100 : 900,
      delay: stagger(sectorId === 'mecanica-naval' ? 18 : 40)
    });
  }, [reduce, sectorId]);

  useEffect(() => {
    playDraw();
  }, [sectorId, playDraw]);

  if (sectorId === 'marketing') {
    return (
      <div className="border border-white/[0.085] bg-[#071226]/70 p-4 md:p-6">
        <h2 className="mb-4 font-mono-tech text-[11px] uppercase tracking-[0.14em] text-slate-400">
          Fluxo de divulgação
        </h2>
        <ol className="grid gap-px bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Ideias e roteiros', 'Escolha das pautas e preparação das gravações'],
            ['Design', 'Criação de peças e aplicação da identidade visual'],
            ['Gravação', 'Captação de imagens e áudio'],
            ['Edição e publicação', 'Montagem dos vídeos e divulgação nos canais da equipe']
          ].map(([title, detail]) => (
            <li key={title} className="bg-[#071226] p-4">
              <p className="font-semibold" style={{ color: accent }}>{title}</p>
              <p className="mt-1.5 text-[13px] leading-snug text-slate-300">{detail}</p>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onClick={playDraw}
      title="Clique para redesenhar o esquema"
      className={`cursor-pointer border border-white/[0.085] bg-[#071226]/70 ${
        sectorId === 'mecanica-naval' ? 'p-3 sm:p-4 md:p-6' : 'p-4 md:p-6'
      }`}
    >
      <div className="mb-3 flex items-center justify-between gap-4 font-mono-tech text-[10px] uppercase tracking-[0.14em] text-slate-500">
        <span>
          {sectorId === 'mecanica-naval' && 'ESQ. 01 — DESENHO TÉCNICO DO VOLANTE (CAD)'}
          {sectorId === 'eletrica' && 'ESQ. 02 — FLUXO ELÉTRICO & TELEMETRIA'}
          {sectorId === 'gestao' && 'ESQ. 03 — CICLO OPERACIONAL & INTEGRAÇÃO'}
        </span>
        <span className="hidden text-slate-600 sm:inline">clique para redesenhar</span>
      </div>

      {/* =========================================
          01 · MECÂNICA NAVAL (CAD REAL DO VOLANTE)
          ========================================= */}
      {sectorId === 'mecanica-naval' && (
        <div className="flex justify-center py-2 sm:py-3">
          <svg
            key={sectorId}
            viewBox={VOLANTE_VIEWBOX}
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-auto w-full max-w-[540px] sm:max-h-[290px]"
            aria-hidden="true"
          >
            {VOLANTE_PATHS.map((d, i) => (
              <path
                key={i}
                className="sch-draw"
                d={d}
                stroke={i === 0 ? accent : 'rgba(226,232,240,0.82)'}
                strokeWidth={i === 0 ? '1.6' : '1.15'}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </svg>
        </div>
      )}

      {/* =========================================
          02 · ELÉTRICA EMBARCADA
          ========================================= */}
      {sectorId === 'eletrica' && (
        <>
          {/* Desktop (horizontal) */}
          <svg
            key={`${sectorId}-desktop`}
            viewBox="0 0 920 180"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="hidden h-auto w-full sm:block"
            aria-hidden="true"
          >
            <rect className="sch-draw" x="34" y="54" width="142" height="72" stroke="#3fb0fe" strokeWidth="1.3" />
            <line className="sch-draw" x1="34" y1="78" x2="176" y2="78" stroke="rgba(63,176,254,0.35)" strokeWidth="1" />
            <line className="sch-draw" x1="34" y1="102" x2="176" y2="102" stroke="rgba(63,176,254,0.35)" strokeWidth="1" />
            <line className="sch-draw" x1="81" y1="54" x2="81" y2="126" stroke="rgba(63,176,254,0.35)" strokeWidth="1" />
            <line className="sch-draw" x1="129" y1="54" x2="129" y2="126" stroke="rgba(63,176,254,0.35)" strokeWidth="1" />

            <rect className="sch-draw" x="256" y="54" width="150" height="72" stroke="#f8fafc" strokeWidth="1.3" />
            <rect className="sch-draw" x="486" y="54" width="150" height="72" stroke="#f8fafc" strokeWidth="1.3" />
            <rect className="sch-draw" x="716" y="54" width="166" height="72" stroke="#ff6705" strokeWidth="1.3" />

            <rect className="sch-draw" x="380" y="142" width="190" height="28" stroke="#3fb0fe" strokeWidth="1.1" />
            <polyline className="sch-draw" points="331,126 331,156 380,156" stroke="rgba(63,176,254,0.55)" strokeWidth="1" />
            <polyline className="sch-draw" points="570,156 799,156 799,126" stroke="rgba(63,176,254,0.55)" strokeWidth="1" />

            <line className="sch-draw" x1="176" y1="90" x2="256" y2="90" stroke="rgba(248,250,252,0.65)" strokeWidth="1.2" />
            <line className="sch-draw" x1="406" y1="90" x2="486" y2="90" stroke="rgba(248,250,252,0.65)" strokeWidth="1.2" />
            <line className="sch-draw" x1="636" y1="90" x2="716" y2="90" stroke="rgba(248,250,252,0.65)" strokeWidth="1.2" />

            <circle className="sch-draw" cx="216" cy="90" r="4" stroke="#3fb0fe" strokeWidth="1.3" fill="#071226" />
            <circle className="sch-draw" cx="446" cy="90" r="4" stroke="#f8fafc" strokeWidth="1.3" fill="#071226" />
            <circle className="sch-draw" cx="676" cy="90" r="4" stroke="#ff6705" strokeWidth="1.3" fill="#071226" />

            <text x="105" y="42" textAnchor="middle" fill="#3fb0fe" fontSize="9.5" fontFamily="JetBrains Mono, monospace" letterSpacing="1.4">
              CAPTAÇÃO SOLAR
            </text>
            <text x="331" y="94" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontFamily="JetBrains Mono, monospace" letterSpacing="1.4">
              POTÊNCIA
            </text>
            <text x="561" y="94" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontFamily="JetBrains Mono, monospace" letterSpacing="1.4">
              ACIONAMENTOS
            </text>
            <text x="799" y="94" textAnchor="middle" fill="#ff6705" fontSize="10" fontFamily="JetBrains Mono, monospace" letterSpacing="1.4">
              PROPULSÃO
            </text>
            <text x="475" y="160" textAnchor="middle" fill="#3fb0fe" fontSize="9.5" fontFamily="JetBrains Mono, monospace" letterSpacing="1.5">
              TELEMETRIA EM TEMPO REAL
            </text>
          </svg>

          {/* Mobile (vertical dedicado) */}
          <svg
            key={`${sectorId}-mobile`}
            viewBox="0 0 320 400"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-auto w-full sm:hidden"
            aria-hidden="true"
          >
            {/* Captação Solar */}
            <rect className="sch-draw" x="34" y="16" width="186" height="62" stroke="#3fb0fe" strokeWidth="1.3" />
            <line className="sch-draw" x1="34" y1="37" x2="220" y2="37" stroke="rgba(63,176,254,0.32)" strokeWidth="1" />
            <line className="sch-draw" x1="34" y1="57" x2="220" y2="57" stroke="rgba(63,176,254,0.32)" strokeWidth="1" />
            <line className="sch-draw" x1="96" y1="16" x2="96" y2="78" stroke="rgba(63,176,254,0.32)" strokeWidth="1" />
            <line className="sch-draw" x1="158" y1="16" x2="158" y2="78" stroke="rgba(63,176,254,0.32)" strokeWidth="1" />
            <text x="127" y="51" textAnchor="middle" fill="#f8fafc" fontSize="11" fontFamily="JetBrains Mono, monospace" letterSpacing="1.5">
              CAPTAÇÃO SOLAR
            </text>

            {/* Potência */}
            <rect className="sch-draw" x="34" y="114" width="186" height="58" stroke="#f8fafc" strokeWidth="1.3" />
            <text x="127" y="147" textAnchor="middle" fill="#e2e8f0" fontSize="11.5" fontFamily="JetBrains Mono, monospace" letterSpacing="1.5">
              POTÊNCIA
            </text>

            {/* Acionamentos */}
            <rect className="sch-draw" x="34" y="208" width="186" height="58" stroke="#f8fafc" strokeWidth="1.3" />
            <text x="127" y="241" textAnchor="middle" fill="#e2e8f0" fontSize="11.5" fontFamily="JetBrains Mono, monospace" letterSpacing="1.5">
              ACIONAMENTOS
            </text>

            {/* Propulsão */}
            <rect className="sch-draw" x="34" y="302" width="186" height="58" stroke="#ff6705" strokeWidth="1.3" />
            <text x="127" y="335" textAnchor="middle" fill="#ff6705" fontSize="11.5" fontFamily="JetBrains Mono, monospace" letterSpacing="1.5">
              PROPULSÃO
            </text>

            {/* Conexões verticais principais */}
            <line className="sch-draw" x1="127" y1="78" x2="127" y2="114" stroke="rgba(248,250,252,0.65)" strokeWidth="1.2" />
            <line className="sch-draw" x1="127" y1="172" x2="127" y2="208" stroke="rgba(248,250,252,0.65)" strokeWidth="1.2" />
            <line className="sch-draw" x1="127" y1="266" x2="127" y2="302" stroke="rgba(248,250,252,0.65)" strokeWidth="1.2" />

            {/* Nós */}
            <circle className="sch-draw" cx="127" cy="96" r="4" stroke="#3fb0fe" strokeWidth="1.3" fill="#071226" />
            <circle className="sch-draw" cx="127" cy="190" r="4" stroke="#f8fafc" strokeWidth="1.3" fill="#071226" />
            <circle className="sch-draw" cx="127" cy="284" r="4" stroke="#ff6705" strokeWidth="1.3" fill="#071226" />

            {/* Ramo lateral de Telemetria */}
            <polyline className="sch-draw" points="220,143 266,143 266,331 220,331" stroke="rgba(63,176,254,0.6)" strokeWidth="1.2" />
            <circle className="sch-draw" cx="266" cy="237" r="4" stroke="#3fb0fe" strokeWidth="1.3" fill="#071226" />
            <text
              x="284"
              y="237"
              textAnchor="middle"
              fill="#3fb0fe"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="1.6"
              transform="rotate(90 284 237)"
            >
              TELEMETRIA EM TEMPO REAL
            </text>
          </svg>
        </>
      )}

      {/* =========================================
          03 · GESTÃO ESTRATÉGICA
          ========================================= */}
      {sectorId === 'gestao' && (
        <>
          {/* Desktop (horizontal) */}
          <svg
            key={`${sectorId}-desktop`}
            viewBox="0 0 920 180"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="hidden h-auto w-full sm:block"
            aria-hidden="true"
          >
            <line className="sch-draw" x1="56" y1="90" x2="864" y2="90" stroke="rgba(148,197,255,0.28)" strokeWidth="1" />

            <line className="sch-draw" x1="90" y1="42" x2="360" y2="42" stroke="#ff6705" strokeWidth="1.5" />
            <line className="sch-draw" x1="300" y1="42" x2="640" y2="42" stroke="rgba(255,103,5,0.45)" strokeWidth="1" strokeDasharray="6 4" />

            <line className="sch-draw" x1="160" y1="90" x2="540" y2="90" stroke="#f8fafc" strokeWidth="1.5" />
            <line className="sch-draw" x1="540" y1="90" x2="820" y2="90" stroke="rgba(248,250,252,0.5)" strokeWidth="1" />

            <line className="sch-draw" x1="250" y1="138" x2="720" y2="138" stroke="#3fb0fe" strokeWidth="1.5" />
            <line className="sch-draw" x1="720" y1="138" x2="850" y2="138" stroke="rgba(63,176,254,0.45)" strokeWidth="1" />

            <line className="sch-draw" x1="160" y1="26" x2="160" y2="154" stroke="rgba(148,197,255,0.16)" strokeWidth="1" />
            <line className="sch-draw" x1="420" y1="26" x2="420" y2="154" stroke="rgba(148,197,255,0.16)" strokeWidth="1" />
            <line className="sch-draw" x1="680" y1="26" x2="680" y2="154" stroke="rgba(148,197,255,0.16)" strokeWidth="1" />

            <circle className="sch-draw" cx="160" cy="42" r="4.5" stroke="#ff6705" strokeWidth="1.4" fill="#071226" />
            <circle className="sch-draw" cx="420" cy="90" r="4.5" stroke="#f8fafc" strokeWidth="1.4" fill="#071226" />
            <circle className="sch-draw" cx="680" cy="138" r="4.5" stroke="#3fb0fe" strokeWidth="1.4" fill="#071226" />
            <circle className="sch-draw" cx="850" cy="90" r="5.5" stroke="#ff6705" strokeWidth="1.5" fill="#071226" />

            <text x="90" y="30" fill="#ff6705" fontSize="9.5" fontFamily="JetBrains Mono, monospace" letterSpacing="1.4">
              FINANCEIRO &amp; COMPRAS
            </text>
            <text x="160" y="78" fill="#e2e8f0" fontSize="9.5" fontFamily="JetBrains Mono, monospace" letterSpacing="1.4">
              GESTÃO DE PROJETOS
            </text>
            <text x="250" y="126" fill="#3fb0fe" fontSize="9.5" fontFamily="JetBrains Mono, monospace" letterSpacing="1.4">
              GESTÃO DE PESSOAS
            </text>
            <text x="850" y="74" textAnchor="end" fill="#ff6705" fontSize="9.5" fontFamily="JetBrains Mono, monospace" letterSpacing="1.4">
              DESAFIO SOLAR
            </text>
          </svg>

          {/* Mobile (vertical dedicado) */}
          <svg
            key={`${sectorId}-mobile`}
            viewBox="0 0 320 330"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-auto w-full sm:hidden"
            aria-hidden="true"
          >
            {/* Eixo vertical principal */}
            <line className="sch-draw" x1="36" y1="30" x2="36" y2="294" stroke="rgba(148,197,255,0.32)" strokeWidth="1.2" />

            {/* Etapa 1: Financeiro */}
            <circle className="sch-draw" cx="36" cy="48" r="5" stroke="#ff6705" strokeWidth="1.5" fill="#071226" />
            <line className="sch-draw" x1="41" y1="48" x2="290" y2="48" stroke="#ff6705" strokeWidth="1.4" />
            <text x="54" y="36" fill="#ff6705" fontSize="10.5" fontFamily="JetBrains Mono, monospace" letterSpacing="1.3">
              03.1 · FINANCEIRO
            </text>
            <text x="54" y="68" fill="#94a3b8" fontSize="10.5" fontFamily="Plus Jakarta Sans, sans-serif">
              Orçamento, compras e logística
            </text>

            {/* Etapa 2: Gestão de Projetos */}
            <circle className="sch-draw" cx="36" cy="130" r="5" stroke="#f8fafc" strokeWidth="1.5" fill="#071226" />
            <line className="sch-draw" x1="41" y1="130" x2="290" y2="130" stroke="#f8fafc" strokeWidth="1.4" />
            <text x="54" y="118" fill="#e2e8f0" fontSize="10.5" fontFamily="JetBrains Mono, monospace" letterSpacing="1.3">
              03.2 · GESTÃO DE PROJETOS
            </text>
            <text x="54" y="150" fill="#94a3b8" fontSize="10.5" fontFamily="Plus Jakarta Sans, sans-serif">
              Cronograma, integração e melhoria de processos
            </text>

            {/* Etapa 3: Gestão de Pessoas */}
            <circle className="sch-draw" cx="36" cy="212" r="5" stroke="#3fb0fe" strokeWidth="1.5" fill="#071226" />
            <line className="sch-draw" x1="41" y1="212" x2="290" y2="212" stroke="#3fb0fe" strokeWidth="1.4" />
            <text x="54" y="200" fill="#3fb0fe" fontSize="10.5" fontFamily="JetBrains Mono, monospace" letterSpacing="1.3">
              03.3 · GESTÃO DE PESSOAS
            </text>
            <text x="54" y="232" fill="#94a3b8" fontSize="10.5" fontFamily="Plus Jakarta Sans, sans-serif">
              Integração e acompanhamento dos membros
            </text>

            {/* Marco final: Desafio Solar */}
            <circle className="sch-draw" cx="36" cy="294" r="6" stroke="#ff6705" strokeWidth="1.6" fill="#071226" />
            <text x="54" y="298" fill="#ff6705" fontSize="11.5" fontFamily="JetBrains Mono, monospace" letterSpacing="1.6">
              DESAFIO SOLAR BRASIL
            </text>
          </svg>
        </>
      )}
    </div>
  );
}
