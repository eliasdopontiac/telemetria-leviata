import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

/**
 * Cartão editorial claro sobre a faixa #F4F7FC (identidade da proposta visual).
 * Foto de mesmo tamanho, título sem serifa forte e acento de cor por setor.
 */
export function SectorBand({ sector, onOpenSector }) {
  const reduce = useReducedMotion();
  const barColor = sector.cardAccent ?? (
    sector.id === 'mecanica-naval'
      ? '#024ed7'
      : sector.id === 'gestao'
        ? '#ff6705'
        : '#040b1a'
  );

  return (
    <motion.article
      initial={reduce ? false : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      onClick={() => onOpenSector?.(sector.id)}
      className="group flex h-full cursor-pointer flex-col justify-between overflow-hidden rounded-sm border border-[#d8e1f0] bg-white transition-colors hover:border-[#024ed7]"
    >
      <div>
        <div
          className={`relative aspect-[16/10] w-full overflow-hidden bg-[#040b1a] ${
            sector.imageFit === 'contain' ? 'p-4' : ''
          }`}
        >
          <img
            src={sector.image}
            alt={sector.imageAlt || `${sector.titleSans} ${sector.titleSerif}`}
            className={`h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] ${
              sector.imageFit === 'contain'
                ? 'object-contain mix-blend-lighten'
                : 'object-cover object-top'
            }`}
            draggable={false}
          />
          <div className="absolute bottom-0 left-0 h-1.5 w-full" style={{ backgroundColor: barColor }} />
        </div>

        <div className="p-6 md:p-7">
          <span className="font-mono-tech text-[11px] font-medium uppercase tracking-[0.14em] text-[#475569]">
            Setor {sector.index}
          </span>

          <h3 className="mt-2 text-2xl font-extrabold leading-tight tracking-[-0.03em] text-[#040b1a] md:text-[1.65rem]">
            {sector.titleSans} {sector.titleSerif}
          </h3>

          <p className="mt-3 text-[14.5px] leading-relaxed text-[#334155]">
            {sector.summary}
          </p>

          <p className="mt-4 font-mono-tech text-[11px] text-[#64748b]">
            {sector.subsectors.map((s) => s.name).join(' · ')}
          </p>
        </div>
      </div>

      <div className="px-6 pb-6 md:px-7 md:pb-7">
        <span className="inline-flex items-center gap-2 border-b-2 border-[#024ed7]/40 pb-0.5 text-[13.5px] font-bold text-[#024ed7] transition-colors group-hover:border-[#024ed7]">
          <span>Ver projetos e esquema</span>
          <span className="link-arrow">→</span>
        </span>
      </div>
    </motion.article>
  );
}
