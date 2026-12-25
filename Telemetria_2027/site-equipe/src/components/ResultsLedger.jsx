import React from 'react';

/**
 * Histórico oficial no Desafio Solar Brasil em fundo claro (#F4F7FC),
 * destacando anos e o pódio nacional de 2018 em laranja (#FF6705).
 */
export function ResultsLedger({ items }) {
  return (
    <div className="overflow-hidden rounded-sm border border-[#d8e1f0] bg-white">
      {items.map((row, idx) => (
        <div
          key={row.year}
          className={`grid items-baseline gap-3 px-5 py-5 transition-colors sm:px-7 md:grid-cols-12 md:gap-8 md:py-6 ${
            idx > 0 ? 'border-t border-[#e2e8f0]' : ''
          } ${row.highlight ? 'bg-[#fff7f0]' : 'hover:bg-[#f8fafc]'}`}
        >
          <div className="flex items-center gap-3 md:col-span-2">
            <span
              className={`font-mono-tech text-2xl font-bold ${
                row.highlight ? 'text-[#c94d00]' : 'text-[#024ed7]'
              }`}
            >
              {row.year}
            </span>
          </div>

          <div className="md:col-span-4">
            <span className="text-2xl font-extrabold tracking-[-0.025em] text-[#040b1a] md:text-3xl">
              {row.rank}
            </span>
            <span
              className={`ml-3 inline-block font-mono-tech text-[11px] font-medium uppercase tracking-wider ${
                row.highlight ? 'text-[#c94d00]' : 'text-[#64748b]'
              }`}
            >
              {row.division}
            </span>
          </div>

          <div className="space-y-4 md:col-span-6">
            {row.awards.length > 0 && (
              <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[14px] leading-relaxed">
                {row.awards.map((award) => (
                  <span
                    key={award}
                    className={row.highlight ? 'font-semibold text-[#040b1a]' : 'text-[#334155]'}
                  >
                    {award}
                  </span>
                ))}
              </div>
            )}
            {row.milestone && (
              <p className="text-[14px] leading-relaxed text-[#334155]">
                <strong className="block font-semibold text-[#040b1a]">{row.milestone.title}</strong>
                {row.milestone.description}
              </p>
            )}
            {row.trophies?.length > 0 && (
              <ul aria-label={`Troféus e homenagens de ${row.year}`} className="grid gap-x-4 gap-y-2 lg:grid-cols-2">
                {row.trophies.map(({ icon, name, detail }) => (
                  <li key={icon} className="flex items-center gap-2">
                    <svg viewBox="0 0 96 96" className="size-12 shrink-0 md:size-14" aria-hidden="true">
                      <use href={`/trofeus.svg#${icon}`} />
                    </svg>
                    <div>
                      <p className="text-[13px] font-bold leading-snug text-[#040b1a]">{name}</p>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#475569]">{detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
