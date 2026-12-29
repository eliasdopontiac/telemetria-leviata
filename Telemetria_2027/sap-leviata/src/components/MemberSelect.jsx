import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { cn } from '../lib/cn';

/**
 * Seletor pesquisável restrito a membros cadastrados, ativos e elegíveis.
 */
export function MemberSelect({
  members = [],
  value,
  onChange,
  placeholder = 'Selecionar membro elegível...',
  disabled = false
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selected = useMemo(
    () => members.find((m) => m.nome === value || m.id === value) || null,
    [members, value]
  );

  const filtrados = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) =>
      `${m.nome} ${m.subsetor || ''} ${m.cargo || ''}`.toLowerCase().includes(q)
    );
  }, [members, query]);

  return (
    <div className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'w-full flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-sm outline-none transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
          open && 'border-[#024ED7] ring-2 ring-[#024ED7]/12'
        )}
      >
        <span className={cn('truncate', selected || value ? 'text-slate-900' : 'text-slate-400')}>
          {selected
            ? (selected.subsetor ? `${selected.nome} (${selected.subsetor})` : `${selected.nome} (${selected.cargo})`)
            : value || placeholder}
        </span>
        <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <div className="absolute left-0 right-0 z-30 mt-1.5 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
            <div className="relative mb-1.5">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Pesquisar por nome ou subsetor..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-[#024ED7] focus:bg-white"
              />
            </div>

            <div className="max-h-48 overflow-y-auto space-y-0.5">
              {filtrados.length === 0 ? (
                <p className="px-2.5 py-3 text-center text-xs text-slate-400">
                  Nenhum membro elegível encontrado.
                </p>
              ) : (
                filtrados.map((m) => {
                  const isSelected = selected?.id === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        onChange(m.nome, m);
                        setQuery('');
                        setOpen(false);
                      }}
                      className={cn(
                        'w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer',
                        isSelected ? 'bg-[#024ED7]/10 text-[#024ED7]' : 'hover:bg-slate-50 text-slate-800'
                      )}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{m.nome}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {[m.subsetor, m.cargo].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                      {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
