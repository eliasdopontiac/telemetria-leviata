import React from 'react';

export default function CircularGauge({
  value = 0,
  min = 0,
  max = 100,
  title,
  unit,
  color = '#3fb0fe',
  warningThreshold,
  dangerThreshold,
  icon: Icon
}) {
  const numVal = typeof value === 'number' && !isNaN(value) ? value : 0;
  const percentage = Math.max(0, Math.min(1, (numVal - min) / (max - min)));

  let activeColor = color;
  let stateLabel = null;
  if (dangerThreshold !== undefined && numVal >= dangerThreshold) {
    activeColor = '#ef4444';
    stateLabel = 'Crítico';
  } else if (warningThreshold !== undefined && numVal >= warningThreshold) {
    activeColor = '#ff6705';
    stateLabel = 'Atenção';
  }

  const r = 50, sw = 8, cx = 60, cy = 60;
  const circ = 2 * Math.PI * r;
  const arc = circ * 0.75;
  const offset = arc - percentage * arc;

  return (
    <div className="gauge-card">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginBottom: 2, gap: 4 }}>
        <span className="gauge-label">{title}</span>
        {Icon && <Icon size={13} weight="duotone" color={stateLabel ? activeColor : 'var(--text-dim)'} />}
      </div>

      <div className="gauge-svg-wrap">
        <svg viewBox="0 0 120 120" style={{ transform: 'rotate(-90deg)' }} aria-hidden="true">
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="rgba(148, 197, 255, 0.12)"
            strokeWidth={sw}
            strokeDasharray={`${arc} ${circ}`}
            strokeLinecap="round"
            transform={`rotate(135 ${cx} ${cy})`}
          />
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke={activeColor}
            strokeWidth={sw}
            strokeDasharray={`${arc} ${circ}`}
            strokeDashoffset={offset}
            strokeLinecap="round"
            transform={`rotate(135 ${cx} ${cy})`}
            style={{
              transition: 'stroke-dashoffset var(--duration-normal) var(--ease-out), stroke var(--duration-normal) var(--ease-out)'
            }}
          />
        </svg>
        <div className="gauge-value-overlay">
          <span className="gauge-value" style={{ color: activeColor }}>
            {numVal % 1 !== 0 ? numVal.toFixed(1) : numVal}
          </span>
          <span className="gauge-unit">{unit}</span>
        </div>
      </div>

      <div className="gauge-range">
        <span>{min}</span>
        <span>{stateLabel || `${max} ${unit}`}</span>
      </div>
    </div>
  );
}
