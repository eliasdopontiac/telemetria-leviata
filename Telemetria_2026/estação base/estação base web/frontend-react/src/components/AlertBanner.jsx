import React, { useEffect, useRef } from 'react';
import { ShieldWarning, Fire, BatteryLow, Sun } from '@phosphor-icons/react';
import { toast } from 'sonner';
import audioAlerts from '../services/audioAlerts';
import { Alert, AlertTitle, AlertDescription } from './ui/alert';

export default function AlertBanner({ telemetryData }) {
  const lastFaultRef = useRef(0);
  const prop = telemetryData?.prop || {};
  const bat = telemetryData?.bateria || {};
  const statusData = telemetryData?.status_data || '';
  const alerts = [];

  if (prop.fardriver_falha > 0) {
    alerts.push({
      id: 'f',
      type: 'critical',
      severityLabel: 'CRÍTICO',
      icon: ShieldWarning,
      title: `FALHA FARDRIVER (CÓD: ${prop.fardriver_falha})`,
      desc: 'Desligue o acelerador e verifique o motor.'
    });
  }
  if (prop.t_motor > 60) {
    alerts.push({
      id: 'tm',
      type: 'warning',
      severityLabel: 'ATENÇÃO',
      icon: Fire,
      title: `MOTOR QUENTE (${prop.t_motor.toFixed(1)} °C)`,
      desc: 'Monitore a corrente e o arrefecimento.'
    });
  }
  if (prop.t_ctrl > 60) {
    alerts.push({
      id: 'tc',
      type: 'warning',
      severityLabel: 'ATENÇÃO',
      icon: Fire,
      title: `CONTROLADOR QUENTE (${prop.t_ctrl.toFixed(1)} °C)`,
      desc: 'Verifique a ventilação.'
    });
  }
  if (bat.soc > 0 && bat.soc < 25) {
    alerts.push({
      id: 'soc',
      type: 'warning',
      severityLabel: 'ATENÇÃO',
      icon: BatteryLow,
      title: `BATERIA BAIXA (${bat.soc.toFixed(1)}%)`,
      desc: 'Economize energia.'
    });
  }
  if (statusData.includes('solar_fallback')) {
    alerts.push({
      id: 'sf',
      type: 'info',
      severityLabel: 'INFO',
      icon: Sun,
      title: 'FALLBACK SOLAR ATIVO',
      desc: 'Usando tensão solar como referência.'
    });
  }

  useEffect(() => {
    if (prop.fardriver_falha > 0 && prop.fardriver_falha !== lastFaultRef.current) {
      toast.error(`Falha Fardriver (Cód. ${prop.fardriver_falha})`, {
        description: 'Desligue o acelerador e inspecione a controladora.'
      });
    }
    lastFaultRef.current = prop.fardriver_falha || 0;
  }, [prop.fardriver_falha]);

  useEffect(() => {
    if (alerts.length > 0) {
      const hasCritical = alerts.some((a) => a.type === 'critical');
      if (hasCritical) {
        audioAlerts.playCritical();
      } else {
        audioAlerts.playWarning();
      }
    }
  }, [alerts.length, prop.fardriver_falha, prop.t_motor, prop.t_ctrl, bat.soc]);

  if (!telemetryData || alerts.length === 0) return null;

  return (
    <div className="flex flex-col gap-1.5 px-2.5 pt-2 shrink-0">
      {alerts.map((a) => {
        const Icon = a.icon;
        const isCrit = a.type === 'critical';
        const isInfo = a.type === 'info';
        const variant = isCrit ? 'destructive' : isInfo ? 'info' : 'warning';

        const iconBg = isCrit ? '#ef4444' : isInfo ? '#024ed7' : '#ff6705';
        const iconFg = isCrit || isInfo ? '#ffffff' : '#040b1a';
        const badgeStyle = isCrit
          ? { background: '#ef4444', color: '#ffffff' }
          : isInfo
            ? { background: '#024ed7', color: '#ffffff' }
            : { background: '#ff6705', color: '#040b1a' };

        return (
          <Alert key={a.id} variant={variant}>
            <div
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded"
              style={{ background: iconBg }}
              aria-hidden="true"
            >
              <Icon size={16} weight="fill" color={iconFg} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center rounded px-1.5 py-0.5 text-[9.5px] font-extrabold tracking-wider"
                  style={{ ...badgeStyle, fontFamily: 'var(--font-mono)' }}
                >
                  {a.severityLabel}
                </span>
                <AlertTitle>{a.title}</AlertTitle>
              </div>
              <AlertDescription className="mt-0.5">{a.desc}</AlertDescription>
            </div>
          </Alert>
        );
      })}
    </div>
  );
}
