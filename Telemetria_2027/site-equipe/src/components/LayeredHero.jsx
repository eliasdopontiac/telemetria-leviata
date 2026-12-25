import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { MagneticLink } from './MagneticLink';
import { TEAM_INFO } from '../data/leviataData';

const EASE = [0.22, 1, 0.36, 1];
const PORTRAIT_INTERVAL = 3500;
const PORTRAITS = [
  { src: '/images/integrante-recorte-v1.png', width: 983, height: 1601 },
  { src: '/images/integrante-recorte-v2.png', width: 941, height: 1672 }
];

/**
 * Abertura em camadas inspirada nos posts oficiais da Leviatã:
 *  - 0–350 ms: forma laranja (#FF6705) entra de lado e se acomoda.
 *  - 100–650 ms: lettering da equipe revelado por máscara vertical.
 *  - 170–850 ms: o retrato recortado sobe e ultrapassa a borda superior da forma.
 *  - Botão principal visível e clicável desde o primeiro instante.
 */
export function LayeredHero() {
  const reduce = useReducedMotion();
  const [motionPaused, setMotionPaused] = useState(false);
  const [activePortrait, setActivePortrait] = useState(PORTRAITS[0]);
  const [loadedPortraits, setLoadedPortraits] = useState([]);

  useEffect(() => {
    const readyPortraits = PORTRAITS.filter((portrait) => loadedPortraits.includes(portrait));
    if (reduce || motionPaused || readyPortraits.length < 2) return;

    const activeIndex = readyPortraits.indexOf(activePortrait);
    const nextPortrait = readyPortraits[(activeIndex + 1) % readyPortraits.length];
    const timer = window.setTimeout(() => {
      setActivePortrait(nextPortrait);
    }, PORTRAIT_INTERVAL);

    return () => window.clearTimeout(timer);
  }, [activePortrait, loadedPortraits, motionPaused, reduce]);

  return (
    <section
      id="topo"
      className="relative isolate overflow-hidden bg-[#024ed7] pt-20 sm:pt-24 md:pt-28"
    >
      <img
        src="/emblema-leviata.svg"
        alt=""
        aria-hidden="true"
        width={170}
        height={170}
        draggable={false}
        className="pointer-events-none absolute -right-16 bottom-5 h-auto w-[290px] select-none opacity-10 blur-[0.5px] sm:-right-20 sm:w-[390px] lg:-right-24 lg:bottom-auto lg:top-8 lg:w-[min(49vw,690px)] lg:opacity-[0.11]"
      />
      <div className="relative mx-auto max-w-[1360px] px-4 sm:px-6 md:px-10">
        <div className="grid items-end gap-3 sm:gap-5 lg:grid-cols-12 lg:gap-10">
          {/* Coluna de texto — compacta no mobile, botão sempre visível desde o frame 0 */}
          <div className="pt-2 lg:col-span-6 lg:pb-16 lg:pt-8">
            <p className="font-mono-tech text-[10.5px] font-medium uppercase tracking-[0.14em] text-white/85 sm:text-[11px]">
              {TEAM_INFO.institutionShort} · {TEAM_INFO.city} · Desde 2015
            </p>

            <h1 className="mt-3 overflow-hidden sm:mt-4">
              <motion.img
                src="/equipe-leviata-lettering.svg"
                alt="Equipe Leviatã"
                width={278}
                height={91}
                draggable={false}
                className="block h-auto w-[min(100%,17rem)] select-none sm:w-[min(100%,23rem)] lg:w-[min(100%,29rem)]"
                initial={reduce ? false : { y: '100%' }}
                animate={{ y: '0%' }}
                transition={{ duration: 0.55, delay: 0.1, ease: EASE }}
              />
            </h1>

            <p className="mt-4 max-w-md text-[14.5px] leading-relaxed text-white/90 sm:mt-5 sm:text-[15.5px]">
              {TEAM_INFO.intro}
            </p>

            {/* Chamada principal — visível desde o frame 0 (sem fade) */}
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 sm:mt-7">
              <MagneticLink
                href={TEAM_INFO.instagramUrl}
                external
                className="inline-flex min-h-[44px] items-center gap-2 rounded-sm bg-[#ff6705] px-4 py-2.5 text-[13px] font-bold text-[#040b1a] transition-colors hover:bg-[#ff7d29] sm:px-5 sm:text-[13.5px]"
              >
                <span>Processo seletivo em breve</span>
                <span aria-hidden="true">↗</span>
              </MagneticLink>

              <MagneticLink
                href="#parcerias"
                className="inline-flex items-center gap-2 border-b-2 border-white/75 pb-1 text-[13px] font-bold text-white transition-colors hover:border-white sm:text-[13.5px]"
              >
                <span>Apoie a equipe</span>
                <span aria-hidden="true">→</span>
              </MagneticLink>
            </div>

          </div>

          <div className="relative mx-auto w-full max-w-[360px] sm:max-w-[440px] lg:col-span-6 lg:max-w-none">
            <div className="relative h-[clamp(260px,80vw,330px)] sm:h-[385px] lg:h-[clamp(430px,40vw,535px)]">
              {/* Camada 1: forma laranja ampla entrando de lado (0–350 ms) */}
              <motion.div
                aria-hidden="true"
                initial={reduce ? false : { x: 70, scaleX: 0.25, opacity: 0.9 }}
                animate={{ x: 0, scaleX: 1, opacity: 1 }}
                transition={{ duration: 0.35, delay: 0, ease: EASE }}
                style={{ transformOrigin: 'right center' }}
                className="absolute bottom-0 right-0 h-[69%] w-[88%] sm:w-[86%] lg:h-[65%] lg:w-[82%]"
              >
                <div
                  className="hero-orange-shape h-full w-full bg-[#ff6705]"
                  style={{ animationPlayState: motionPaused ? 'paused' : 'running' }}
                />
              </motion.div>

              <motion.div
                initial={reduce ? false : { y: 88, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.68, delay: 0.17, ease: EASE }}
                className="pointer-events-none absolute inset-0"
              >
                {PORTRAITS.map((portrait, index) => (
                  <motion.img
                    key={portrait.src}
                    src={portrait.src}
                    alt="Integrante da Equipe Leviatã com o uniforme da equipe"
                    aria-hidden={portrait !== activePortrait}
                    width={portrait.width}
                    height={portrait.height}
                    fetchPriority={index === 0 ? 'high' : 'low'}
                    onLoad={() => setLoadedPortraits((loaded) => loaded.includes(portrait) ? loaded : [...loaded, portrait])}
                    initial={false}
                    animate={{ opacity: portrait === activePortrait ? 1 : 0 }}
                    transition={{ duration: reduce ? 0 : 0.65, ease: 'easeInOut' }}
                    className="absolute left-[52%] top-0 h-[122%] w-auto max-w-none -translate-x-1/2 lg:left-[55%] lg:h-[115%]"
                  />
                ))}
              </motion.div>

              {!reduce && (
                <button
                  type="button"
                  onClick={() => setMotionPaused((paused) => !paused)}
                  aria-label={motionPaused ? 'Retomar animação e troca dos retratos' : 'Pausar animação e troca dos retratos'}
                  className="absolute bottom-3 right-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#040b1a] text-white hover:bg-[#132444] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span aria-hidden="true">{motionPaused ? '▶' : 'Ⅱ'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Faixa de fechamento fina separando a abertura da foto coletiva */}
      <div aria-hidden="true" className="h-1 w-full bg-[#040b1a]" />
    </section>
  );
}
