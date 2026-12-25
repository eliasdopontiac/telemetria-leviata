import React from 'react';
import { BatteryCharging, Sun, Lightning, ArrowRight, Clock, ShieldCheck } from '@phosphor-icons/react';

export default function BatteryWidget({ telemetryData }) {
  const b = telemetryData?.bateria || {};
  const s = telemetryData?.solar || {};
  const p = telemetryData?.prop || {};

  const soc = b.soc ?? telemetryData?.soc ?? 0;
  const vBat = b.tensao_bat ?? telemetryData?.v_bat ?? 0;
  const potSolar = s.pot ?? telemetryData?.pot_solar ?? 0;
  const iMotor = p.i_motor ?? telemetryData?.i_motor ?? 0;
  const potMotor = iMotor * vBat;
  const potSaldo = potSolar - potMotor;

  let estimativaHoras = '--';
  if (potSaldo < 0 && Math.abs(potSaldo) > 10 && soc > 0) {
    const horas = (2500 * (soc / 100)) / Math.abs(potSaldo);
    estimativaHoras = horas > 10 ? '> 10h' : `${horas.toFixed(1)}h`;
  } else if (potSaldo >= 0) {
    estimativaHoras = '∞';
  }

  const socColor = soc > 0 && soc < 25 ? '#ef4444' : soc > 0 && soc < 40 ? '#ff8a3d' : '#4ade80';
  const saldoColor = potSaldo >= 0 ? '#4ade80' : '#f87171';

  return (
    <div className="card" style={{ flex: 1 }}>
      <div className="card-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <BatteryCharging size={15} weight="duotone" color="#4ade80" />
          <span className="card-title" style={{ color: 'var(--text-main)' }}>Fluxo de Energia</span>
        </div>
        <span className="card-badge">LiFePO4 51.2V</span>
      </div>

      {/* Barra de Carga */}
      <div style={{ marginBottom: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: 10.5, fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums', marginBottom: 5 }}>
          <span style={{ color: 'var(--text-muted)' }}>Carga Útil</span>
          <span style={{ color: socColor, fontWeight: 700, minWidth: '14ch', textAlign: 'right' }}>
            {soc.toFixed(1)}% ({vBat.toFixed(1)}V)
          </span>
        </div>
        <div className="battery-bar-grid">
          {Array.from({ length: 10 }).map((_, i) => {
            const rangeMin = i * 10;
            const rangeMax = (i + 1) * 10;
            const filled = soc >= rangeMax - 5;
            const isLow = rangeMax <= 20;
            const tooltipText = isLow
              ? `Faixa Crítica (${rangeMin}% - ${rangeMax}%): Nível mínimo para proteção dos módulos LiFePO4`
              : `Nível de Carga (${rangeMin}% - ${rangeMax}%)`;

            return (
              <div
                key={i}
                className="battery-cell"
                title={tooltipText}
                style={{
                  background: filled ? (isLow ? '#ef4444' : '#22c55e') : 'rgba(148, 197, 255, 0.08)',
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Fluxo Solar -> Motor */}
      <div className="battery-flow-grid">
        <div>
          <Sun size={14} weight="duotone" color="#fbbf24" style={{ margin: '0 auto 3px' }} />
          <div style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Solar</div>
          <div style={{ fontSize: 13.5, fontWeight: 800, fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums', color: '#fbbf24' }}>
            +{potSolar.toFixed(0)} W
          </div>
        </div>
        <div>
          <ArrowRight size={16} weight="bold" color={saldoColor} aria-hidden="true" />
        </div>
        <div>
          <Lightning size={14} weight="duotone" color="#3fb0fe" style={{ margin: '0 auto 3px' }} />
          <div style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Motor</div>
          <div style={{ fontSize: 13.5, fontWeight: 800, fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums', color: '#3fb0fe' }}>
            -{potMotor.toFixed(0)} W
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, paddingTop: 8, borderTop: '1px solid var(--border-glass)', fontSize: 10.5, fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'var(--text-muted)' }}>
          <Clock size={12} weight="duotone" color="var(--primary)" />
          <span>Autonomia:</span>
          <strong style={{ color: 'var(--text-main)' }}>{estimativaHoras}</strong>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <ShieldCheck size={12} weight="duotone" color={saldoColor} />
          <span style={{ color: saldoColor, fontWeight: 700, minWidth: '7ch', textAlign: 'right' }}>
            {potSaldo >= 0 ? `+${potSaldo.toFixed(0)}` : potSaldo.toFixed(0)} W
          </span>
        </div>
      </div>
    </div>
  );
}
