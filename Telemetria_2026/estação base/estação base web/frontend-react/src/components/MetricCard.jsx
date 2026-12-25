import React from 'react';
import { Card } from './ui/card';
import { cn } from '../lib/utils';

const colorSchemes = {
  primary: {
    iconWrap: 'border-[#3fb0fe]/30 bg-[#3fb0fe]/10',
    iconColor: '#3fb0fe',
    text: 'text-[#3fb0fe]',
    bar: 'bg-[#3fb0fe]',
  },
  royal: {
    iconWrap: 'border-[#024ed7]/50 bg-[#024ed7]/15',
    iconColor: '#60a5fa',
    text: 'text-[#60a5fa]',
    bar: 'bg-[#024ed7]',
  },
  solar: {
    iconWrap: 'border-[#f59e0b]/35 bg-[#f59e0b]/10',
    iconColor: '#fbbf24',
    text: 'text-[#fbbf24]',
    bar: 'bg-[#f59e0b]',
  },
  battery: {
    iconWrap: 'border-[#22c55e]/35 bg-[#22c55e]/10',
    iconColor: '#4ade80',
    text: 'text-[#4ade80]',
    bar: 'bg-[#22c55e]',
  },
  warning: {
    iconWrap: 'border-[#ff6705]/40 bg-[#ff6705]/12',
    iconColor: '#ff8a3d',
    text: 'text-[#ff8a3d]',
    bar: 'bg-[#ff6705]',
  },
  danger: {
    iconWrap: 'border-[#ef4444]/45 bg-[#ef4444]/12',
    iconColor: '#f87171',
    text: 'text-[#f87171]',
    bar: 'bg-[#ef4444]',
  },
};

export default function MetricCard({
  title,
  value,
  unit,
  subtitle,
  subtext,
  icon: Icon,
  colorScheme = 'primary',
  progress,
  progressMax = 100,
  statusLed,
}) {
  const theme = colorSchemes[colorScheme] || colorSchemes.primary;
  const displaySub = subtitle || subtext;
  const pct = typeof progress === 'number'
    ? Math.min(100, Math.max(0, (progress / (progressMax || 100)) * 100))
    : null;

  return (
    <Card className="metric-card">
      <div className="metric-top">
        <span className="metric-label">{title}</span>
        <div className="flex items-center gap-1.5 shrink-0">
          {statusLed && <span className={`led led-${statusLed}`} aria-hidden="true" />}
          {Icon && (
            <div className={cn('rounded-md border p-1', theme.iconWrap)}>
              <Icon size={13} weight="duotone" color={theme.iconColor} />
            </div>
          )}
        </div>
      </div>

      <div className="metric-value-row">
        <span className={cn('metric-value tabular-nums', theme.text)}>
          {value !== undefined && value !== null ? value : '--'}
        </span>
        {unit && <span className="metric-unit">{unit}</span>}
      </div>

      {displaySub && <div className="metric-subtitle">{displaySub}</div>}

      {pct !== null && (
        <div className="metric-bar" aria-hidden="true">
          <div className={cn('metric-bar-fill', theme.bar)} style={{ width: `${pct}%` }} />
        </div>
      )}
    </Card>
  );
}
