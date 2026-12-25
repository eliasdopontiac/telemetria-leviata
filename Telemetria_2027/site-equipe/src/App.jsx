import React, { useCallback, useEffect, useState } from 'react';
import Lenis from 'lenis';
import { useReducedMotion } from 'motion/react';

import { Navbar } from './components/Navbar';
import { LayeredHero } from './components/LayeredHero';
import { EngineeringSection } from './components/EngineeringSection';
import { BoatStage3D } from './components/BoatStage3D';
import { PoraquePointerBoat } from './components/PoraquePointerBoat';
import { PoraqueWordmark } from './components/PoraqueWordmark';
import { ProjectPhoto } from './components/ProjectPhoto';
import { MaskReveal } from './components/MaskReveal';
import { MagneticLink } from './components/MagneticLink';
import { SectorBand } from './components/SectorBand';
import { SectorDetailPage } from './components/SectorDetailPage';
import { ResultsLedger } from './components/ResultsLedger';
import { PublicationsLedger } from './components/PublicationsLedger';
import { SponsorsGrid } from './components/SponsorsGrid';
import { StickyFooter } from './components/StickyFooter';
import {
  TEAM_INFO,
  PORAQUE_PHOTOS,
  ADVISORS,
  SECTORS,
  RESULTS_LEDGER,
  PUBLICATIONS,
  THESES,
  SCIENTIFIC_INITIATIONS,
  SPONSORS
} from './data/leviataData';

function parseSectorHash(hash) {
  const match = /^#setores\/([a-z0-9-]+)$/i.exec(hash || '');
  if (!match) return null;
  return SECTORS.some((s) => s.id === match[1]) ? match[1] : null;
}

export default function App() {
  const reduce = useReducedMotion();
  const [activeSectorId, setActiveSectorId] = useState(() =>
    parseSectorHash(window.location.hash)
  );

  const activeSector = activeSectorId
    ? SECTORS.find((s) => s.id === activeSectorId) || null
    : null;

  const openSector = useCallback((id) => {
    window.history.pushState(null, '', `#setores/${id}`);
    setActiveSectorId(id);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const navigateHome = useCallback((hash = '#topo') => {
    setActiveSectorId(null);
    window.history.pushState(null, '', hash);
    requestAnimationFrame(() => {
      if (hash === '#topo') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }, []);

  useEffect(() => {
    const syncFromHash = () => {
      const next = parseSectorHash(window.location.hash);
      setActiveSectorId(next);
      if (next) {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };
    window.addEventListener('hashchange', syncFromHash);
    window.addEventListener('popstate', syncFromHash);
    return () => {
      window.removeEventListener('hashchange', syncFromHash);
      window.removeEventListener('popstate', syncFromHash);
    };
  }, []);

  useEffect(() => {
    if (reduce) return;
    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true
    });

    let rafId;
    const raf = (time) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [reduce]);

  return (
    <div className="relative min-h-screen bg-[#040b1a] text-slate-50">
      <Navbar onNavigate={navigateHome} />

      {activeSector ? (
        <main className="relative z-10 bg-[#040b1a]">
          <SectorDetailPage
            sector={activeSector}
            allSectors={SECTORS}
            onBack={() => navigateHome('#setores')}
            onSelectSector={openSector}
          />
        </main>
      ) : (
        <main className="relative z-10">
          {/* =====================================================
              1. ABERTURA — AZUL ROYAL #024ED7 + RETRATO + FORMA LARANJA
              ===================================================== */}
          <LayeredHero />

          {/* =====================================================
              2. FAIXA CLARA #F4F7FC — FOTO COLETIVA + SETORES + ENGENHARIAS
              ===================================================== */}
          <section className="bg-[#f4f7fc] py-12 text-[#040b1a] md:py-20">
            <div className="mx-auto max-w-[1360px] px-4 sm:px-6 md:px-10">
              {/* Foto coletiva ampla */}
              <figure id="equipe">
                <div className="overflow-hidden rounded-sm bg-[#040b1a]">
                  <img
                    src="/images/team-hero.jpg"
                    alt="Foto coletiva da Equipe Leviatã UEA segurando a bandeira oficial"
                    className="aspect-[16/10] w-full object-cover object-[50%_26%] md:aspect-[21/9]"
                    draggable={false}
                  />
                </div>
                <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#475569]">
                  <span>Equipe Leviatã · Escola Superior de Tecnologia / UEA</span>
                  <span>Manaus, AM</span>
                </figcaption>
              </figure>

              <div id="setores" className="scroll-mt-24 pt-14 md:pt-20">
                <div className="mb-10 grid items-end gap-4 lg:grid-cols-12">
                  <div className="lg:col-span-7">
                    <span className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.14em] text-[#024ed7]">
                      Estrutura da Equipe
                    </span>
                    <h2 className="mt-2.5 text-3xl font-extrabold tracking-[-0.03em] text-[#040b1a] md:text-5xl">
                      Quatro setores, onze frentes de atuação.
                    </h2>
                  </div>
                  <p className="text-[14.5px] leading-relaxed text-[#334155] lg:col-span-5">
                    Cada setor atua de forma integrada no desenvolvimento e na competição do Poraquê. Clique em um cartão para ver projetos e o esquema técnico da área.
                  </p>
                </div>

                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
                  {SECTORS.map((sector) => (
                    <SectorBand
                      key={sector.id}
                      sector={sector}
                      onOpenSector={openSector}
                    />
                  ))}
                </div>
              </div>

              {/* Seção interativa: Onde sua engenharia entra no Poraquê */}
              <div className="mt-14 md:mt-20">
                <EngineeringSection onOpenSector={openSector} />
              </div>
            </div>
          </section>

          {/* =====================================================
              3. PROJETO PORAQUÊ — AZUL-MARINHO #040B1A (3D + FOTOS + ORIENTADORES)
              ===================================================== */}
          <section id="projeto" className="relative isolate scroll-mt-24 bg-[#040b1a] py-16 text-slate-50 md:py-24">
            <PoraquePointerBoat />
            <div className="relative mx-auto max-w-[1360px] px-4 sm:px-6 md:px-10">
              <div className="grid items-start gap-10 lg:grid-cols-12">
                <div className="lg:col-span-4">
                  <span className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#3fb0fe]">
                    O Projeto
                  </span>
                  <h2 className="mt-3 text-3xl font-extrabold tracking-[-0.03em] text-white md:text-4xl">
                    <MaskReveal>
                      <span className="block">Catamarã solar</span>
                      <PoraqueWordmark className="mt-3 block h-auto w-full max-w-[225px] md:max-w-[265px]" />
                    </MaskReveal>
                  </h2>
                  <p className="mt-5 text-[14.5px] leading-relaxed text-slate-300">
                    {TEAM_INFO.projectSummary}
                  </p>
                  <p className="mt-4 font-mono-tech text-[11px] text-slate-400">
                    Arraste o modelo 3D para inspecionar a silhueta externa.
                  </p>
                </div>

                <div className="lg:col-span-8">
                  <BoatStage3D />
                </div>
              </div>

              <div className="mt-14 grid gap-5 md:grid-cols-2">
                {PORAQUE_PHOTOS.map((photo, index) => (
                  <ProjectPhoto key={photo.src} photo={photo} caption={`Fig. ${String(index + 1).padStart(2, '0')} — ${photo.caption}`} />
                ))}
              </div>

              {/* Orientação acadêmica */}
              <div className="mt-14 border-t border-white/[0.085] pt-10">
                <div className="grid items-baseline gap-6 md:grid-cols-12 md:gap-8">
                  <div className="md:col-span-4">
                    <span className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#3fb0fe]">
                      Orientadores do Projeto
                    </span>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-slate-400">
                      Acompanhamento docente vinculado à Universidade do Estado do Amazonas.
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 md:col-span-8">
                    {ADVISORS.map((advisor) => (
                      <div
                        key={advisor.code}
                        className="rounded-sm bg-[#071226] px-6 py-5"
                      >
                        <span className="font-mono-tech text-[10px] tracking-[0.12em] text-slate-500">
                          {advisor.code}
                        </span>
                        <span className="mt-2 block text-lg font-extrabold tracking-[-0.02em] text-white">
                          {advisor.name}
                        </span>
                        <span className="mt-1 block font-mono-tech text-[11px] text-slate-400">
                          {advisor.institution}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* =====================================================
              4. FAIXA CLARA #F4F7FC — HISTÓRICO, PRODUÇÃO E PARCERIAS
              ===================================================== */}
          <section className="bg-[#f4f7fc] py-16 text-[#040b1a] md:py-24">
            <div className="mx-auto max-w-[1360px] px-4 sm:px-6 md:px-10">
              {/* Histórico DSB */}
              <div id="historico" className="scroll-mt-24">
                <div className="mb-10 grid items-end gap-4 lg:grid-cols-12">
                  <div className="lg:col-span-7">
                    <span className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.14em] text-[#c94d00]">
                      Competições · {TEAM_INFO.competition}
                    </span>
                    <h2 className="mt-2.5 text-3xl font-extrabold tracking-[-0.03em] text-[#040b1a] md:text-5xl">
                      Resultados {RESULTS_LEDGER[0].year}–{RESULTS_LEDGER.at(-1).year}.
                    </h2>
                  </div>
                  <p className="text-[14.5px] leading-relaxed text-[#334155] lg:col-span-5">
                    Classificações oficiais da Equipe Leviatã na Classe Catamarã, com pódio nacional em 2018 e premiações de inovação, banner acadêmico e vídeo.
                  </p>
                </div>

                <ResultsLedger items={RESULTS_LEDGER} />

              </div>

              {/* Produção Científica */}
              <div id="producao" className="mt-16 scroll-mt-24 border-t border-[#d8e1f0] pt-16 md:mt-24 md:pt-20">
                <div className="mb-10 grid items-end gap-4 lg:grid-cols-12">
                  <div className="lg:col-span-7">
                    <span className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.14em] text-[#024ed7]">
                      Pesquisa &amp; Extensão · UEA / EST
                    </span>
                    <h2 className="mt-2.5 text-3xl font-extrabold tracking-[-0.03em] text-[#040b1a] md:text-5xl">
                      Produção científica.
                    </h2>
                  </div>
                  <p className="text-[14.5px] leading-relaxed text-[#334155] lg:col-span-5">
                    Artigos publicados em congressos nacionais, TCCs da UEA e registros de iniciação científica vinculados ao barco Poraquê.
                  </p>
                </div>

                <PublicationsLedger
                  articles={PUBLICATIONS}
                  theses={THESES}
                  initiations={SCIENTIFIC_INITIATIONS}
                />
              </div>

              {/* Parcerias — título no claro, grade em #040B1A preservando contraste das logos brancas */}
              <div id="parcerias" className="mt-16 scroll-mt-24 border-t border-[#d8e1f0] pt-16 md:mt-24 md:pt-20">
                <div className="mb-10 grid items-end gap-4 lg:grid-cols-12">
                  <div className="lg:col-span-6">
                    <span className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.14em] text-[#024ed7]">
                      Patrocinadores &amp; Apoio
                    </span>
                    <h2 className="mt-2.5 text-3xl font-extrabold tracking-[-0.03em] text-[#040b1a] md:text-4xl">
                      Organizações que viabilizam o projeto.
                    </h2>
                  </div>
                  <p className="text-[14.5px] leading-relaxed text-[#334155] lg:col-span-6">
                    Empresas e instituições presentes no casco do Poraquê, na infraestrutura da EST/UEA e no custeio das etapas nacionais.
                  </p>
                </div>

                <div className="overflow-hidden rounded-sm bg-[#040b1a] text-slate-50">
                  <SponsorsGrid sponsors={SPONSORS} />
                </div>
              </div>
            </div>
          </section>

          {/* =====================================================
              5. CHAMADA FINAL — AZUL ROYAL #024ED7 (FECHA O CICLO COM A ABERTURA)
              ===================================================== */}
          <section
            id="contato"
            className="relative overflow-hidden bg-[#024ed7] py-16 text-white md:py-20"
          >
            <img
              src="/emblema-leviata.svg"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 top-1/2 h-auto w-[300px] -translate-y-1/2 select-none opacity-[0.09] md:w-[480px]"
              draggable={false}
            />

            <div className="relative mx-auto max-w-[1360px] px-4 sm:px-6 md:px-10">
              <div className="grid items-center gap-8 md:grid-cols-12">
                <div className="md:col-span-8">
                  <span className="font-mono-tech text-[11px] font-medium uppercase tracking-[0.14em] text-white/85">
                    Participe ou apoie · Ciclo 2027
                  </span>
                  <h2 className="mt-3 text-3xl font-extrabold leading-tight tracking-[-0.03em] text-white md:text-5xl">
                    Construa o Poraquê com a Equipe Leviatã.
                  </h2>
                  <p className="mt-4 max-w-xl text-[15.5px] leading-relaxed text-white/90">
                    Acompanhe a abertura do processo seletivo para estudantes da UEA ou fale com nossa equipe de Marketing para cotas de patrocínio e contrapartidas.
                  </p>
                  <div className="mt-6 flex flex-wrap items-center gap-5">
                    <MagneticLink
                      href={TEAM_INFO.instagramUrl}
                      external
                      className="inline-flex min-h-[48px] items-center gap-2 rounded-sm bg-[#ff6705] px-6 py-3 text-[14px] font-bold text-[#040b1a] transition-colors hover:bg-[#ff7d29]"
                    >
                      <span>Processo seletivo em breve</span>
                      <span aria-hidden="true">↗</span>
                    </MagneticLink>

                    <MagneticLink
                      href={TEAM_INFO.githubUrl}
                      external
                      className="inline-flex items-center gap-2 border-b-2 border-white/75 pb-1 text-[14px] font-bold text-white transition-colors hover:border-white"
                    >
                      <span>GitHub da equipe</span>
                      <span aria-hidden="true">↗</span>
                    </MagneticLink>
                  </div>
                </div>
                <div className="relative aspect-[4/5] w-full max-w-[230px] justify-self-center overflow-hidden rounded-sm bg-[#fe6603] md:col-span-4">
                  <img
                    src="/images/integrante-processo-seletivo.png"
                    alt="Integrante da Leviatã com o uniforme da equipe, em retrato da campanha do processo seletivo"
                    width={960}
                    height={1280}
                    className="absolute -left-[14%] -top-[36%] w-[200%] max-w-none"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              </div>
            </div>
          </section>
        </main>
      )}

      <StickyFooter onNavigate={navigateHome} />
    </div>
  );
}
