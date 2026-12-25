import React, { useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { DEFAULT_ENGINEERING_VIEW, ENGINEERING_COURSES } from '../data/leviataData';

const SECTOR_META = [
  { id: 'mecanica-naval', index: '01', name: 'Mecânica Naval', accent: '#024ed7' },
  { id: 'eletrica', index: '02', name: 'Elétrica Embarcada', accent: '#0f172a' },
  { id: 'gestao', index: '03', name: 'Gestão Estratégica', accent: '#ff6705' }
];

const LETTER_FLIP = {
  front: { rotateX: 0 },
  top: (index) => ({
    rotateX: 90,
    transition: { delay: index * 0.03, duration: 0.42, ease: [0.22, 1, 0.36, 1] }
  })
};

/**
 * Seção "Onde sua engenharia entra no Poraquê".
 * - Desktop: botões de seleção acessíveis por teclado acima de 3 blocos iguais.
 * - Mobile: seletor nativo <select> com nomes completos + blocos empilhados.
 */
export function EngineeringSection({ onOpenSector }) {
  const reduce = useReducedMotion();
  const [selectedId, setSelectedId] = useState('');
  const headingRef = useRef(null);
  const headingInView = useInView(headingRef, { once: true, amount: 0.7 });

  const selectedCourse = ENGINEERING_COURSES.find((c) => c.id === selectedId) || null;
  const activeView = selectedCourse || DEFAULT_ENGINEERING_VIEW;

  return (
    <div id="engenharias" className="scroll-mt-24 border-t border-[#d8e1f0] pt-14 md:pt-20">
      <div className="mb-8 grid items-end gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <span className="font-mono-tech text-[11px] font-medium uppercase tracking-[0.14em] text-[#024ed7]">
            Colaboração Interdisciplinar · EST / UEA
          </span>
          <h2
            ref={headingRef}
            aria-label="Onde sua engenharia entra no Poraquê."
            className="mt-2.5 text-3xl font-extrabold tracking-[-0.03em] text-[#040b1a] md:text-4xl"
          >
            Onde{' '}
            {reduce ? (
              <span className="text-[#024ed7]">sua engenharia</span>
            ) : (
              <motion.span
                aria-hidden="true"
                initial="front"
                animate={headingInView ? 'top' : 'front'}
                whileHover="front"
              >
                {['sua', 'engenharia'].map((word, wordIndex) => (
                  <React.Fragment key={word}>
                    {wordIndex > 0 && ' '}
                    <span className="inline-block whitespace-nowrap">
                      {Array.from(word, (letter, index) => (
                        <span key={index} className="inline-block [perspective:18em]">
                          <motion.span
                            className="relative inline-block [transform-style:preserve-3d]"
                            custom={index + (wordIndex === 0 ? 0 : 4)}
                            variants={LETTER_FLIP}
                          >
                            <span className="inline-block [backface-visibility:hidden] [transform:translateZ(0.6em)]">{letter}</span>
                            <span className="absolute inset-0 text-[#024ed7] [backface-visibility:hidden] [transform:rotateX(-90deg)_translateZ(0.6em)]">{letter}</span>
                          </motion.span>
                        </span>
                      ))}
                    </span>
                  </React.Fragment>
                ))}
              </motion.span>
            )}{' '}
            entra no Poraquê.
          </h2>
        </div>
        <p className="text-[14.5px] leading-relaxed text-[#334155] lg:col-span-5">
          O Poraquê reúne estudantes de diferentes engenharias. Escolha seu curso e veja como sua formação pode contribuir com o barco, a telemetria e a operação da equipe.
        </p>
      </div>

      {/* Seletor nativo no celular */}
      <div className="mb-6 md:hidden">
        <label
          htmlFor="engenharia-select"
          className="mb-2 block font-mono-tech text-[11px] font-medium uppercase tracking-[0.12em] text-[#475569]"
        >
          Escolha sua engenharia
        </label>
        <select
          id="engenharia-select"
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="min-h-[48px] w-full rounded-sm border border-[#cbd5e1] bg-white px-4 py-2.5 text-[14.5px] font-semibold text-[#040b1a] focus:border-[#024ed7] focus:outline-none focus:ring-2 focus:ring-[#024ed7]/20"
        >
          <option value="">Visão conjunta do Poraquê</option>
          {ENGINEERING_COURSES.map((course) => (
            <option key={course.id} value={course.id}>
              {course.name}
            </option>
          ))}
        </select>
      </div>

      {/* Seletor em botões no desktop */}
      <div className="mb-7 hidden md:block">
        <div
          role="group"
          aria-label="Escolha sua engenharia"
          className="flex flex-wrap gap-2"
        >
          <button
            type="button"
            onClick={() => setSelectedId('')}
            aria-pressed={selectedId === ''}
            className={`min-h-[38px] rounded-sm border px-3.5 py-1.5 text-[13px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#024ed7] ${
              selectedId === ''
                ? 'border-[#024ed7] bg-[#024ed7] text-white'
                : 'border-[#cbd5e1] bg-white text-[#1e293b] hover:border-[#024ed7] hover:text-[#024ed7]'
            }`}
          >
            Visão conjunta
          </button>

          {ENGINEERING_COURSES.map((course) => {
            const active = selectedId === course.id;
            return (
              <button
                key={course.id}
                type="button"
                onClick={() => setSelectedId(course.id)}
                aria-pressed={active}
                className={`min-h-[38px] rounded-sm border px-3.5 py-1.5 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#024ed7] ${
                  active
                    ? 'border-[#024ed7] bg-[#024ed7] text-white'
                    : 'border-[#cbd5e1] bg-white text-[#1e293b] hover:border-[#024ed7] hover:text-[#024ed7]'
                }`}
              >
                {course.shortName}
              </button>
            );
          })}
        </div>
      </div>

      {/* Três blocos de contribuição — containers fixos para evitar flicker/travamento na troca */}
      <div className="grid gap-5 md:grid-cols-3">
        {SECTOR_META.map((meta, idx) => {
          const item = activeView.contributions[meta.id];
          return (
            <article
              key={meta.id}
              className="flex h-full flex-col justify-between overflow-hidden rounded-sm border border-[#d8e1f0] bg-white"
            >
              <div
                className="h-1.5 w-full"
                style={{ backgroundColor: meta.accent }}
              />
              <motion.div
                key={`${selectedId || 'default'}-${meta.id}`}
                initial={reduce ? false : { opacity: 0.25, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.2,
                  delay: reduce ? 0 : idx * 0.03,
                  ease: [0.22, 1, 0.36, 1]
                }}
                style={{ willChange: 'transform, opacity' }}
                className="flex flex-1 flex-col justify-between p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tech text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#64748b]">
                      Setor {meta.index}
                    </span>
                    {selectedCourse && (
                      <span className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.1em] text-[#024ed7]">
                        {selectedCourse.shortName}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2.5 text-xl font-extrabold tracking-[-0.025em] text-[#040b1a]">
                    {meta.name}
                  </h3>

                  <p className="mt-3 text-[14.5px] leading-relaxed text-[#334155]">
                    {item.text}
                  </p>
                </div>

                <div className="mt-6">
                  {item.sectorId ? (
                    <button
                      type="button"
                      onClick={() => onOpenSector?.(item.sectorId)}
                      className="group inline-flex items-center gap-1.5 border-b-2 border-[#024ed7]/40 pb-0.5 text-[13px] font-bold text-[#024ed7] transition-colors hover:border-[#024ed7]"
                    >
                      <span>{item.linkLabel}</span>
                      <span className="link-arrow">→</span>
                    </button>
                  ) : item.externalUrl ? (
                    <a
                      href={item.externalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="group inline-flex items-center gap-1.5 border-b-2 border-[#024ed7]/40 pb-0.5 text-[13px] font-bold text-[#024ed7] transition-colors hover:border-[#024ed7]"
                    >
                      <span>{item.linkLabel}</span>
                      <span className="link-arrow">↗</span>
                    </a>
                  ) : (
                    <a
                      href={item.href}
                      className="group inline-flex items-center gap-1.5 border-b-2 border-[#024ed7]/40 pb-0.5 text-[13px] font-bold text-[#024ed7] transition-colors hover:border-[#024ed7]"
                    >
                      <span>{item.linkLabel}</span>
                      <span className="link-arrow">↓</span>
                    </a>
                  )}
                </div>
              </motion.div>
            </article>
          );
        })}
      </div>

      <p className="mt-5 font-mono-tech text-[10.5px] leading-relaxed text-[#64748b]">
        Possibilidades de colaboração baseadas nas engenharias regulares da EST/UEA. As vagas e atividades abertas variam conforme o ciclo da equipe.
      </p>
    </div>
  );
}
