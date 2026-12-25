import React, { useMemo, useState, useEffect, useCallback } from 'react';
import Map from 'react-map-gl/maplibre';
import DeckGL from '@deck.gl/react';
import { PathLayer, IconLayer } from '@deck.gl/layers';
import { NavigationArrow, Compass, MapPin, Crosshair } from '@phosphor-icons/react';
import { ensurePmtilesProtocol, getOfflineMapStyle, RACE_CENTER } from '../config/mapStyle';

ensurePmtilesProtocol();

const METRICS = [
  { id: 'vel', label: 'Vel', unit: 'nós', min: 0, max: 14 },
  { id: 'pot', label: 'Potência', unit: 'W', min: 0, max: 3500 },
  { id: 'i_motor', label: 'Corrente', unit: 'A', min: 0, max: 80 },
  { id: 'solar', label: 'Solar', unit: 'W', min: 0, max: 1200 },
  { id: 'lora', label: 'LoRa', unit: 'dBm', min: -120, max: -50 }
];

const BOAT_ICON_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24">' +
      '<path d="M12 2L19 21L12 17L5 21L12 2Z" fill="#ff6b00" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round"/>' +
    '</svg>'
  );

function extractPoint(item) {
  const n = item?.nav || {};
  const p = item?.prop || {};
  const s = item?.solar || {};
  const b = item?.bateria || {};
  const sig = item?.sinal || {};

  const lat = parseFloat(n.lat ?? item?.lat) || 0;
  const lon = parseFloat(n.lon ?? item?.lon) || 0;
  if (!lat || !lon) return null;

  const velKmh = parseFloat(n.vel ?? item?.vel) || 0;
  const velNos = velKmh * 0.539957;
  const iMotor = parseFloat(p.i_motor ?? item?.i_motor) || 0;
  const vBat = parseFloat(b.tensao_bat ?? item?.v_bat) || 0;
  const pot = vBat * iMotor;
  const solar = parseFloat(s.pot ?? item?.pot_solar) || 0;
  const lora = parseFloat(sig.lora ?? item?.sinal_lora) || -100;

  return {
    coord: [lon, lat],
    vel: velNos,
    pot,
    i_motor: iMotor,
    solar,
    lora,
    ts: item?.timestamp_iso || n.gps_hora || ''
  };
}

function valueToRgb(value, min, max) {
  const t = Math.max(0, Math.min(1, (value - min) / (max - min || 1)));
  // Ciano (#00f2fe) -> Amarelo Solar (#ffb703) -> Laranja/Vermelho (#ff4d00)
  if (t < 0.5) {
    const k = t * 2;
    return [
      Math.round(0 + (255 - 0) * k),
      Math.round(242 + (183 - 242) * k),
      Math.round(254 + (3 - 254) * k),
      220
    ];
  }
  const k = (t - 0.5) * 2;
  return [
    255,
    Math.round(183 + (69 - 183) * k),
    Math.round(3 + (0 - 3) * k),
    235
  ];
}

export default function RaceMap({ telemetryData, history = [] }) {
  const [activeMetric, setActiveMetric] = useState('vel');
  const [followBoat, setFollowBoat] = useState(true);
  const [hoverInfo, setHoverInfo] = useState(null);
  const [viewState, setViewState] = useState(RACE_CENTER);

  const nav = telemetryData?.nav || {};
  const lat = parseFloat(nav.lat ?? telemetryData?.lat) || 0;
  const lon = parseFloat(nav.lon ?? telemetryData?.lon) || 0;
  const proa = parseFloat(nav.proa ?? telemetryData?.proa) || 0;
  const sats = nav.gps_satelites ?? telemetryData?.gps_satelites ?? 0;

  const isManaus = lat !== 0 && lat > -12;
  const mapStyle = useMemo(() => getOfflineMapStyle(isManaus ? -3.119 : -22.415), [isManaus]);

  const boatPos = useMemo(
    () => (lat !== 0 && lon !== 0 ? [lon, lat] : [RACE_CENTER.longitude, RACE_CENTER.latitude]),
    [lat, lon]
  );

  useEffect(() => {
    if (followBoat && lat !== 0 && lon !== 0) {
      setViewState((prev) => ({
        ...prev,
        longitude: lon,
        latitude: lat
      }));
    }
  }, [followBoat, lat, lon]);

  const metricCfg = useMemo(
    () => METRICS.find((m) => m.id === activeMetric) || METRICS[0],
    [activeMetric]
  );

  // Buffer de segmentos para colorização na GPU (máx 10.800 pontos = 3h @ 1Hz)
  const segments = useMemo(() => {
    const pts = [];
    const startIdx = Math.max(0, history.length - 10800);
    for (let i = startIdx; i < history.length; i++) {
      const pt = extractPoint(history[i]);
      if (pt) pts.push(pt);
    }
    const segs = [];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const val = b[activeMetric];
      segs.push({
        path: [a.coord, b.coord],
        color: valueToRgb(val, metricCfg.min, metricCfg.max),
        point: b
      });
    }
    return segs;
  }, [history, activeMetric, metricCfg]);

  const layers = useMemo(() => {
    return [
      new PathLayer({
        id: 'leviata-race-path',
        data: segments,
        getPath: (d) => d.path,
        getColor: (d) => d.color,
        getWidth: 4,
        widthMinPixels: 2.5,
        widthMaxPixels: 8,
        capRounded: true,
        jointRounded: true,
        pickable: true,
        onHover: (info) => setHoverInfo(info.object ? info : null),
        updateTriggers: {
          getColor: [activeMetric, segments.length]
        }
      }),
      new IconLayer({
        id: 'leviata-boat-marker',
        data: [{ position: boatPos, proa }],
        getPosition: (d) => d.position,
        getIcon: () => ({
          url: BOAT_ICON_SVG,
          width: 48,
          height: 48,
          anchorX: 24,
          anchorY: 24
        }),
        getSize: 34,
        getAngle: (d) => -d.proa,
        billboard: false
      })
    ];
  }, [segments, boatPos, proa, activeMetric]);

  const handleViewStateChange = useCallback(({ viewState: next, interactionState }) => {
    if (interactionState?.isDragging || interactionState?.isZooming) {
      setFollowBoat(false);
    }
    setViewState(next);
  }, []);

  return (
    <div className="card map-card">
      <div className="card-header" style={{ flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <NavigationArrow size={14} weight="duotone" color="#ff6b00" />
          <span className="card-title">Raia da Prova (deck.gl)</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
          {METRICS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setActiveMetric(m.id)}
              style={{
                padding: '2px 7px',
                fontSize: 10,
                fontFamily: 'var(--font-mono)',
                borderRadius: 6,
                border: '1px solid',
                borderColor: activeMetric === m.id ? 'rgba(0,242,254,0.6)' : 'rgba(255,255,255,0.1)',
                background: activeMetric === m.id ? 'rgba(0,242,254,0.15)' : 'rgba(15,23,42,0.6)',
                color: activeMetric === m.id ? '#00f2fe' : '#94a3b8',
                cursor: 'pointer'
              }}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 8, fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-dim)', alignItems: 'center' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            <Compass size={11} weight="duotone" color="#ffb703" />
            <strong style={{ color: 'var(--text-main)' }}>{proa.toFixed(0)}°</strong>
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            <MapPin size={11} weight="duotone" color="#00e676" />
            <strong style={{ color: 'var(--text-main)' }}>{sats} sats</strong>
          </span>
          <button
            type="button"
            onClick={() => {
              setFollowBoat(true);
              setViewState((prev) => ({ ...prev, longitude: boatPos[0], latitude: boatPos[1] }));
            }}
            title="Centralizar no barco"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 3,
              padding: '2px 6px',
              borderRadius: 6,
              border: '1px solid',
              borderColor: followBoat ? 'rgba(0,230,118,0.5)' : 'rgba(255,255,255,0.12)',
              background: followBoat ? 'rgba(0,230,118,0.12)' : 'transparent',
              color: followBoat ? '#00e676' : '#94a3b8',
              cursor: 'pointer'
            }}
          >
            <Crosshair size={11} />
          </button>
        </div>
      </div>

      <div className="map-body" style={{ position: 'relative' }}>
        <DeckGL
          viewState={viewState}
          onViewStateChange={handleViewStateChange}
          controller={true}
          layers={layers}
          useDevicePixels={1}
          style={{ width: '100%', height: '100%' }}
        >
          <Map mapStyle={mapStyle} attributionControl={false} />
        </DeckGL>

        {hoverInfo?.object?.point && (
          <div
            style={{
              position: 'absolute',
              left: hoverInfo.x + 12,
              top: hoverInfo.y + 12,
              pointerEvents: 'none',
              background: 'rgba(9, 14, 24, 0.92)',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              borderRadius: 8,
              padding: '6px 9px',
              fontSize: 10.5,
              fontFamily: 'var(--font-mono)',
              color: '#e2e8f0',
              zIndex: 20,
              fontVariantNumeric: 'tabular-nums'
            }}
          >
            <div><strong>Vel:</strong> {hoverInfo.object.point.vel.toFixed(1)} nós</div>
            <div><strong>Pot:</strong> {hoverInfo.object.point.pot.toFixed(0)} W ({hoverInfo.object.point.i_motor.toFixed(1)} A)</div>
            <div><strong>Solar:</strong> {hoverInfo.object.point.solar.toFixed(0)} W | <strong>LoRa:</strong> {hoverInfo.object.point.lora.toFixed(0)} dBm</div>
          </div>
        )}
      </div>
    </div>
  );
}
