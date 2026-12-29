import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(Number(value) || 0);
}

export function formatDateShort(isoDate) {
  if (!isoDate) return '—';
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return isoDate;
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short'
  })
    .format(new Date(year, month - 1, day))
    .replace('.', '');
}

export function formatDateFull(isoDate) {
  if (!isoDate) return '—';
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return isoDate;
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(new Date(year, month - 1, day));
}

const DAY_MS = 86400000;

export function getCurrentLocalIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export function addDaysIso(isoDate, days) {
  const ms = parseIsoDateMs(isoDate);
  if (ms === null) return isoDate;
  return msToIso(ms + days * DAY_MS);
}

export function parseIsoDateMs(isoDate) {
  if (!isoDate || typeof isoDate !== 'string') return null;
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  const [year, month, day] = parts;
  return Date.UTC(year, month - 1, day);
}

function msToIso(ms) {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(
    d.getUTCDate()
  ).padStart(2, '0')}`;
}

export function computeTimelineScale(isoDates, paddingDays = 2) {
  const valid = (isoDates || []).map(parseIsoDateMs).filter((ms) => ms !== null);
  if (valid.length === 0) {
    const fallbackStart = Date.UTC(2027, 0, 1);
    const fallbackEnd = Date.UTC(2027, 0, 31);
    return {
      minIso: msToIso(fallbackStart),
      maxIso: msToIso(fallbackEnd),
      percentOf: () => 0,
      spanPercent: () => ({ leftPct: 0, widthPct: 4 })
    };
  }
  const minMs = Math.min(...valid) - paddingDays * DAY_MS;
  const maxMs = Math.max(...valid) + paddingDays * DAY_MS;
  const totalSpan = Math.max(DAY_MS, maxMs - minMs);

  const percentOf = (iso) => {
    const ms = parseIsoDateMs(iso);
    if (ms === null) return 0;
    return Math.min(100, Math.max(0, ((ms - minMs) / totalSpan) * 100));
  };

  const spanPercent = (startIso, endIso) => {
    const startMs = parseIsoDateMs(startIso) ?? minMs;
    const endMs = Math.max(startMs, parseIsoDateMs(endIso) ?? startMs);
    const leftPct = Math.min(96, Math.max(0, ((startMs - minMs) / totalSpan) * 100));
    const rightPct = Math.min(100, Math.max(leftPct, ((endMs + DAY_MS - minMs) / totalSpan) * 100));
    return {
      leftPct,
      widthPct: Math.max(3, Math.min(100 - leftPct, rightPct - leftPct))
    };
  };

  return {
    minIso: msToIso(minMs),
    maxIso: msToIso(maxMs),
    percentOf,
    spanPercent
  };
}
