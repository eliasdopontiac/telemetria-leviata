import React, { useState } from 'react';
import { motion } from 'motion/react';
import { MaskReveal } from './MaskReveal';
import { MagneticLink } from './MagneticLink';
import { SectorSchematic } from './SectorSchematic';
import { ProjectPhoto } from './ProjectPhoto';
import { TEAM_INFO } from '../data/leviataData';

/**
 * Página dedicada a cada setor.
 * Mantém a estética editorial 1px sem brilhos neon, com alternância rápida
 * entre setores, detalhamento de subsetores e projetos desenvolvidos na área.
 */
export function SectorDetailPage({ sector, allSectors, onBack, onSelectSector }) {
  const [filter, setFilter] = useState('Todos');

  const currentIdx = allSectors.findIndex((s) => s.id === sector.id);
  const nextSector = allSectors[(currentIdx + 1) % allSectors.length];
  const projectCategories = new Set(sector.projects.map((project) => project.category));
  const filterOptions = ['Todos', ...sector.subsectors.map((sub) => sub.name).filter((name) => projectCategories.has(name))];
  const visibleProjects =
    filter === 'Todos'
      ? sector.projects
      : sector.projects.filter((p) => p.category === filter);

  return (
    <motion.div
      key={sector.id}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="min-h-screen bg-[#040b1a] pb-20 pt-24 text-slate-50 md:pb-28 md:pt-28"
    >
      {/* Trilhos verticais arquitetônicos */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-y-0 left-1/2 z-0 hidden w-full max-w-[1360px] -translate-x-1/2 border-x border-[#3fb0fe]/[0.06] xl:block"
      />

      {/* Barra superior de contexto + abas de troca rápida entre setores */}
      <div className="relative z-10 border-b border-white/[0.085]">
        <div className="mx-auto flex max-w-[1360px] flex-col gap-4 px-6 py-4 md:flex-row md:items-center md:justify-between md:px-10">
          <button
            type="button"
            onClick={onBack}
            className="group inline-flex w-fit items-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.14em] text-slate-400 transition-colors hover:text-white"
          >
            <span className="transition-transform group-hover:-translate-x-0.5">←</span>
            <span>Voltar para visão geral</span>
          </button>

          <div
            role="tablist"
            aria-label="Alternar setor"
            className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0"
          >
            {allSectors.map((item) => {
              const active = item.id === sector.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setFilter('Todos');
                    onSelectSector(item.id);
                  }}
                  className={`shrink-0 rounded-full border px-3 py-1.5 font-mono-tech text-[11px] transition-colors ${
                    active
                      ? 'border-white/25 bg-white/[0.08] text-white'
                      : 'border-transparent text-slate-400 hover:border-white/10 hover:text-slate-200'
                  }`}
                >
                  <span className="mr-1.5" style={{ color: active ? item.accent : undefined }}>
                    {item.index}
                  </span>
                  <span>{item.titleSans}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Cabeçalho monumental do setor — unificado com a abertura azul royal */}
      <section className="relative z-10 border-b border-white/15 bg-[#024ed7] py-12 md:py-16">
        <img
          src="/emblema-leviata.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 top-4 h-auto w-[280px] select-none opacity-[0.09] md:w-[440px]"
          draggable={false}
        />
        <div className="relative mx-auto max-w-[1360px] px-5 sm:px-6 md:px-10">
          <div className="grid items-end gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="flex items-center gap-3">
                <span className="h-[2px] w-8 bg-[#ff6705]" />
                <span className="font-mono-tech text-[11px] font-medium uppercase tracking-[0.16em] text-white/90">
                  Setor {sector.index} · {TEAM_INFO.institutionShort}
                </span>
              </div>

              <h1 className="mt-4 text-[clamp(2.4rem,5.8vw,4.8rem)] font-extrabold leading-[0.98] tracking-[-0.04em] text-white">
                <MaskReveal immediate>
                  {sector.titleSans} {sector.titleSerif}
                </MaskReveal>
              </h1>
            </div>

            <div className="lg:col-span-5">
              <p className="text-[15.5px] leading-relaxed text-white/90">
                {sector.extendedIntro}
              </p>
            </div>
          </div>

          {/* Frentes de atuação em faixa limpa */}
          <div className={`mt-10 grid gap-px rounded-sm bg-white/15 ${sector.focusAreas.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-4'}`}>
            {sector.focusAreas.map((area, i) => (
              <div key={area} className="bg-[#040b1a]/80 p-5">
                <span className="font-mono-tech text-[10px] font-semibold text-[#3fb0fe]">
                  0{i + 1}
                </span>
                <p className="mt-2 text-[13.5px] leading-snug text-slate-100">
                  {area}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Projeto em destaque + Esquema técnico animado */}
      <section className="relative z-10 border-b border-white/[0.085] py-12 md:py-16">
        <div className="mx-auto max-w-[1360px] px-5 sm:px-6 md:px-10">
          <div className={sector.detailPhoto ? 'mb-8 grid gap-4 md:grid-cols-[3fr_2fr]' : 'mb-8'}>
            {sector.projects[0] && (
              <div className={`flex flex-col justify-between gap-5 rounded-sm bg-[#071226] p-6 md:p-8 ${sector.detailPhoto ? '' : 'md:flex-row md:items-end'}`}>
                <div>
                  <span className="font-mono-tech text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#ff6705]">
                    Projeto em destaque · {sector.projects[0].code}
                  </span>
                  <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.025em] text-white md:text-3xl">
                    {sector.projects[0].title}
                  </h2>
                  <p className="mt-2.5 max-w-2xl text-[14.5px] leading-relaxed text-slate-300">
                    {sector.projects[0].description}
                  </p>
                </div>
                <span className="shrink-0 font-mono-tech text-[10.5px] uppercase tracking-[0.12em] text-[#3fb0fe]">
                  {sector.projects[0].status}
                </span>
              </div>
            )}
            {sector.detailPhoto && <ProjectPhoto photo={sector.detailPhoto} />}
          </div>

          <SectorSchematic sectorId={sector.id} accent={sector.accent} />

          {sector.workshopPhotos && (
            <div className="mt-8 grid gap-5 md:grid-cols-2">
              {sector.workshopPhotos.map((photo) => <ProjectPhoto key={photo.src} photo={photo} />)}
            </div>
          )}
        </div>
      </section>

      {/* Detalhamento dos subsetores */}
      <section className="relative z-10 border-b border-white/[0.085] py-16 md:py-24">
        <div className="mx-auto max-w-[1360px] px-6 md:px-10">
          <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <span className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-slate-500">
                Estrutura Interna
              </span>
              <h2 className="mt-2.5 text-3xl font-semibold tracking-[-0.03em] text-slate-50 md:text-4xl">
                Subsetores e{' '}
                <span className="font-serif-editorial text-slate-300">
                  entregas práticas.
                </span>
              </h2>
            </div>
            <p className="max-w-sm text-[13.5px] leading-relaxed text-slate-400">
              Cada frente possui escopo próprio e colabora diretamente com os demais subsetores da embarcação.
            </p>
          </div>

          <div
            className="grid border-y border-white/[0.085] lg:grid-cols-[repeat(var(--subsector-columns),minmax(0,1fr))] lg:divide-x lg:divide-white/[0.085]"
            style={{ '--subsector-columns': sector.subsectors.length }}
          >
            {sector.subsectors.map((sub) => (
              <div
                key={sub.code}
                className="flex flex-col justify-between border-b border-white/[0.085] py-8 last:border-b-0 lg:border-b-0 lg:px-8 lg:first:pl-0 lg:last:pr-0"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className="font-mono-tech text-[11px]"
                      style={{ color: sector.accent }}
                    >
                      {sub.code}
                    </span>
                    {projectCategories.has(sub.name) && (
                      <button
                        type="button"
                        onClick={() => {
                          setFilter(sub.name);
                          document.querySelector('#projetos-setor')?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="font-mono-tech text-[10.5px] text-slate-400 transition-colors hover:text-white"
                      >
                        Ver projetos ↓
                      </button>
                    )}
                  </div>

                  <h3 className="mt-4 text-2xl font-semibold tracking-[-0.02em] text-slate-50">
                    {sub.name}
                  </h3>
                  <p className="mt-3 text-[14px] leading-relaxed text-slate-400">
                    {sub.detail}
                  </p>
                </div>

                <ul className="mt-6 space-y-2.5 border-t border-white/[0.08] pt-5">
                  {sub.deliverables.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-[13px] leading-snug text-slate-300"
                    >
                      <span
                        className="mt-2 h-1 w-1 shrink-0 rounded-full"
                        style={{ backgroundColor: sector.accent }}
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Projetos desenvolvidos na área */}
      <section id="projetos-setor" className="relative z-10 border-b border-white/[0.085] py-16 md:py-24">
        <div className="mx-auto max-w-[1360px] px-6 md:px-10">
          <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <span className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-slate-500">
                Portfólio da Área
              </span>
              <h2 className="mt-2.5 text-3xl font-semibold tracking-[-0.03em] text-slate-50 md:text-4xl">
                Projetos{' '}
                <span className="font-serif-editorial text-slate-300">
                  desenvolvidos.
                </span>
              </h2>
            </div>

            {/* Filtro limpo por subsetor */}
            <div className="flex flex-wrap gap-2">
              {filterOptions.map((opt) => {
                const active = filter === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setFilter(opt)}
                    className={`rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition-colors ${
                      active
                        ? 'border-white/25 bg-white/[0.1] text-white'
                        : 'border-white/[0.09] text-slate-400 hover:border-white/20 hover:text-slate-200'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-px border border-white/[0.085] bg-white/[0.085] md:grid-cols-2">
            {visibleProjects.map((proj) => (
              <article
                key={proj.code}
                className="flex flex-col justify-between bg-[#040b1a] p-6 transition-colors hover:bg-[#071226] md:p-8"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="font-mono-tech text-[11px]"
                      style={{ color: sector.accent }}
                    >
                      {proj.code} · {proj.category.toUpperCase()}
                    </span>
                    <span className="font-mono-tech text-[10.5px] uppercase tracking-[0.1em] text-slate-500">
                      {proj.status}
                    </span>
                  </div>

                  <h3 className="mt-4 text-2xl font-semibold tracking-[-0.02em] text-slate-50">
                    {proj.title}
                  </h3>
                  <p className="mt-3 text-[14px] leading-relaxed text-slate-400">
                    {proj.description}
                  </p>
                </div>

                {proj.photo && (
                  <div className="mt-7">
                    <ProjectPhoto photo={proj.photo} />
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Próximo setor + CTA */}
      <section className="relative z-10 pt-16 md:pt-20">
        <div className="mx-auto max-w-[1360px] px-6 md:px-10">
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="notched-panel flex min-h-[220px] flex-col justify-between p-6 md:p-9 lg:col-span-7">
              <span className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#ff6705]">
                Processo seletivo · Em breve
              </span>
              <div className="mt-8">
                <h3 className="text-2xl font-semibold tracking-[-0.02em] text-slate-50 md:text-3xl">
                  Quer atuar em {sector.titleSans} {sector.titleSerif}?
                </h3>
                <p className="mt-2.5 max-w-lg text-[14px] leading-relaxed text-slate-400">
                  Acompanhe a abertura do próximo processo seletivo pelo Instagram oficial da Equipe Leviatã.
                </p>
                <div className="mt-5">
                  <MagneticLink
                    href={TEAM_INFO.instagramUrl}
                    external
                    className="group inline-flex w-fit items-center gap-2 border-b border-white/30 pb-1 text-sm font-medium text-white hover:border-[#ff6705] hover:text-[#ff6705]"
                  >
                    <span>Acompanhar {TEAM_INFO.instagramHandle}</span>
                    <span className="link-arrow">↗</span>
                  </MagneticLink>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setFilter('Todos');
                onSelectSector(nextSector.id);
              }}
              className="group notched-panel flex min-h-[220px] flex-col justify-between p-6 text-left transition-colors hover:bg-[#0a1833] md:p-9 lg:col-span-5"
            >
              <span className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-slate-500">
                Próximo setor · {nextSector.index}
              </span>
              <div className="mt-8 flex w-full items-end justify-between gap-4">
                <div>
                  <span className="block text-2xl font-semibold tracking-[-0.02em] text-slate-50 md:text-3xl">
                    {nextSector.titleSans}{' '}
                    <span className="font-serif-editorial text-slate-300">
                      {nextSector.titleSerif}
                    </span>
                  </span>
                </div>
                <span
                  className="link-arrow text-xl"
                  style={{ color: nextSector.accent }}
                >
                  →
                </span>
              </div>
            </button>
          </div>
        </div>
      </section>
    </motion.div>
  );
}
