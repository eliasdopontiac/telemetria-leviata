import React, { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { LeviataLogo } from './LeviataLogo';

const NAV_LINKS = [
  { label: 'Projeto', href: '#projeto' },
  { label: 'Setores', href: '#setores' },
  { label: 'Histórico', href: '#historico' },
  { label: 'Produção', href: '#producao' },
  { label: 'Parcerias', href: '#parcerias' }
];

export function Navbar({ onNavigate }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  const handleLink = (e, href) => {
    setOpen(false);
    if (onNavigate) {
      e.preventDefault();
      onNavigate(href);
    }
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className="fixed left-0 right-0 top-0 z-50 flex flex-col items-center px-3 pt-3 sm:px-4">
      <div
        className={`flex w-full items-center justify-between rounded-md transition-all duration-300 ${
          scrolled || open
            ? 'max-w-[1360px] bg-[#040b1a]/96 px-4 py-2.5 shadow-lg shadow-black/25'
            : 'max-w-[1360px] bg-[#040b1a]/88 px-4 py-2.5'
        }`}
      >
        <a
          href="#topo"
          onClick={(e) => handleLink(e, '#topo')}
          className="flex items-center gap-3 focus-visible:outline-none"
        >
          <LeviataLogo height={34} />
          <span className="text-[14px] font-bold tracking-[-0.02em] text-white">
            Equipe Leviatã
          </span>
        </a>

        <nav aria-label="Navegação principal" className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => handleLink(e, item.href)}
              className="text-[13px] font-semibold text-slate-200 transition-colors hover:text-[#3fb0fe]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href="#parcerias"
            onClick={(e) => handleLink(e, '#parcerias')}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-sm bg-[#ff6705] px-3.5 py-1.5 text-[12.5px] font-bold text-[#040b1a] transition-colors hover:bg-[#ff7d29]"
          >
            <span className="sm:hidden">Apoiar</span>
            <span className="hidden sm:inline">Apoie a equipe</span>
          </a>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={open}
            className="inline-flex h-9 w-9 items-center justify-center rounded-sm bg-white/10 text-white transition-colors hover:bg-white/20 md:hidden"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Menu móvel */}
      {open && (
        <nav
          aria-label="Menu móvel"
          className="mt-2 w-full max-w-[1360px] rounded-md bg-[#040b1a]/98 p-4 shadow-xl shadow-black/40 md:hidden"
        >
          <div className="flex flex-col divide-y divide-white/10">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleLink(e, item.href)}
                className="flex min-h-[44px] items-center justify-between py-2.5 text-[15px] font-semibold text-white transition-colors hover:text-[#3fb0fe]"
              >
                <span>{item.label}</span>
                <span className="text-xs text-slate-400">→</span>
              </a>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
