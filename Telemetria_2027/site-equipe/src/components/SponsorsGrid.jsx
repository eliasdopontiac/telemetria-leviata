import React, { useState } from 'react';

/**
 * Grade de patrocinadores 1px contínua (estilo Linear / Vercel / SkyAgent)
 * com iluminação sutil seguindo o cursor.
 */
export function SponsorsGrid({ sponsors }) {
  const [pos, setPos] = useState({ x: -300, y: -300, inside: false });

  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      inside: true
    });
  };

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={() => setPos((p) => ({ ...p, inside: false }))}
      className="relative grid grid-cols-2 border-l border-t border-white/[0.085] sm:grid-cols-3 lg:grid-cols-4"
    >
      {/* Foco radial único varrendo a grade */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
        style={{
          opacity: pos.inside ? 1 : 0,
          background: `radial-gradient(360px circle at ${pos.x}px ${pos.y}px, rgba(255,255,255,0.06), transparent 65%)`
        }}
      />

      {sponsors.map((s) => {
        const content = (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-tech text-[9.5px] uppercase tracking-[0.12em] text-slate-500 sm:text-[10px]">
                {s.type}
              </span>
              {s.instagram && (
                <span className="link-arrow font-mono-tech text-[11px] text-slate-500 transition-colors group-hover:text-[#3fb0fe]">
                  ↗
                </span>
              )}
            </div>
            {s.logo ? (
              <div className="mt-4 flex h-12 items-center sm:h-14">
                <img
                  src={s.logo}
                  alt={s.name}
                  className={`max-h-full max-w-[140px] object-contain opacity-95 transition-opacity group-hover:opacity-100 sm:max-w-[160px] ${
                    s.badge ? 'rounded-sm bg-white p-1.5' : ''
                  }`}
                  draggable={false}
                />
              </div>
            ) : (
              <span className="mt-4 text-[15px] font-semibold leading-snug tracking-[-0.015em] text-slate-100 sm:text-base md:text-lg">
                {s.name}
              </span>
            )}
          </>
        );

        const cellClass =
          'group relative flex min-h-[126px] flex-col justify-between border-b border-r border-white/[0.085] p-4 transition-colors hover:bg-white/[0.025] sm:min-h-[146px] sm:p-6';

        return s.instagram ? (
          <a
            key={s.name}
            href={s.instagram}
            target="_blank"
            rel="noreferrer"
            title={`Abrir Instagram de ${s.name}`}
            className={cellClass}
          >
            {content}
          </a>
        ) : (
          <div key={s.name} className={cellClass}>
            {content}
          </div>
        );
      })}

      {/* Faixa de fechamento limpa para completar a malha 4x2 + CTA */}
      <a
        href="#contato"
        className="group relative col-span-2 flex min-h-[96px] flex-col justify-between border-b border-r border-white/[0.085] bg-[#024ed7]/[0.08] p-5 transition-colors hover:bg-[#024ed7]/25 sm:col-span-3 sm:flex-row sm:items-center sm:px-6 lg:col-span-4"
      >
        <span className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#ff6705]">
          Cota 2027 · Patrocínio
        </span>
        <span className="mt-2 inline-flex items-center gap-2 text-[16px] font-medium leading-snug text-slate-100 sm:mt-0">
          <span>Sua marca aqui</span>
          <span className="link-arrow shrink-0 text-[#3fb0fe]">↗</span>
        </span>
      </a>
    </div>
  );
}
