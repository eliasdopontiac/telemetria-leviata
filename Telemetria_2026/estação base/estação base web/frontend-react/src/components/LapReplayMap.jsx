import React, { useEffect, useMemo, useState, useCallback } from 'react';
import Map from 'react-map-gl/maplibre';
import DeckGL from '@deck.gl/react';
import { PathLayer } from '@deck.gl/layers';
import { TripsLayer } from '@deck.gl/geo-layers';
import { Play, Pause, ArrowsClockwise, Crosshair } from '@phosphor-icons/react';
import { fetchSessoes, fetchHistoricoSessao } from '../services/api';
import { ensurePmtilesProtocol, getOfflineMapStyle, RACE_CENTER } from '../config/mapStyle';

ensurePmtilesProtocol();

function buildTrip(rows, color) {
  const path = [];
  const timestamps = [];
  let t0 = null;

  for (const r of rows) {
    const n = r.nav || {};
    const lat = parseFloat(n.lat ?? r.lat) || 0;
    const lon = parseFloat(n.lon ?? r.lon) || 0;
    if (!lat || !lon) continue;

    const ms = r.timestamp_iso ? Date.parse(r.timestamp_iso) : NaN;
    const tSec = Number.isFinite(ms) ? ms / 1000 : path.length;
    if (t0 === null) t0 = tSec;

    path.push([lon, lat]);
    timestamps.push(Math.max(0, tSec - t0));
  }

  return { path, timestamps, color, duration: timestamps[timestamps.length - 1] || 0 };
}

function interpolatePosition(trip, t) {
  if (!trip || trip.path.length === 0) return null;
  if (t <= 0) return trip.path[0];
  const { path, timestamps } = trip;
  if (t >= timestamps[timestamps.length - 1]) return path[path.length - 1];

  for (let i = 1; i < timestamps.length; i++) {
    if (timestamps[i] >= t) {
      const span = timestamps[i] - timestamps[i - 1] || 1;
      const k = (t - timestamps[i - 1]) / span;
      return [
        path[i - 1][0] + (path[i][0] - path[i - 1][0]) * k,
        path[i - 1][1] + (path[i][1] - path[i - 1][1]) * k
      ];
    }
  }
  return path[0];
}

export default function LapReplayMap({ currentHistory = [] }) {
  const [sessoes, setSessoes] = useState([]);
  const [sessaoA, setSessaoA] = useState('current');
  const [sessaoB, setSessaoB] = useState('');
  const [rowsA, setRowsA] = useState([]);
  const [rowsB, setRowsB] = useState([]);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(5);
  const [currentTime, setCurrentTime] = useState(0);
  const [followBoat, setFollowBoat] = useState(true);
  const [viewState, setViewState] = useState(RACE_CENTER);

  useEffect(() => {
    fetchSessoes()
      .then((list) => setSessoes(Array.isArray(list) ? list : []))
      .catch(() => setSessoes([]));
  }, []);

  useEffect(() => {
    if (sessaoA === 'current') {
      setRowsA(currentHistory);
      return;
    }
    if (!sessaoA) {
      setRowsA([]);
      return;
    }
    fetchHistoricoSessao(sessaoA, 20000)
      .then((d) => setRowsA(Array.isArray(d) ? d : []))
      .catch(() => setRowsA([]));
  }, [sessaoA, currentHistory]);

  useEffect(() => {
    if (!sessaoB) {
      setRowsB([]);
      return;
    }
    fetchHistoricoSessao(sessaoB, 20000)
      .then((d) => setRowsB(Array.isArray(d) ? d : []))
      .catch(() => setRowsB([]));
  }, [sessaoB]);

  const trips = useMemo(() => {
    const list = [];
    const a = buildTrip(rowsA, [0, 242, 254]);
    if (a.path.length > 1) list.push(a);
    const b = buildTrip(rowsB, [255, 107, 0]);
    if (b.path.length > 1) list.push(b);
    return list;
  }, [rowsA, rowsB]);

  const firstCoord = useMemo(() => {
    for (const t of trips) {
      if (t.path.length > 0) return t.path[0];
    }
    return null;
  }, [trips]);

  const isManaus = firstCoord ? firstCoord[1] > -12 : false;
  const mapStyle = useMemo(() => getOfflineMapStyle(isManaus ? -3.119 : -22.415), [isManaus]);

  // Centraliza automaticamente no ponto GPS inicial da sessão carregada
  useEffect(() => {
    if (firstCoord && followBoat && !playing) {
      setViewState((prev) => ({
        ...prev,
        longitude: firstCoord[0],
        latitude: firstCoord[1],
        zoom: 14.5
      }));
    }
  }, [firstCoord, followBoat, playing]);

  // Durante o replay, acompanha o barco da Volta A se "Seguir" estiver ativo
  useEffect(() => {
    if (!playing || !followBoat || trips.length === 0) return;
    const pos = interpolatePosition(trips[0], currentTime);
    if (pos) {
      setViewState((prev) => ({
        ...prev,
        longitude: pos[0],
        latitude: pos[1]
      }));
    }
  }, [playing, followBoat, trips, currentTime]);

  const maxDuration = useMemo(
    () => Math.max(10, ...trips.map((t) => t.duration)),
    [trips]
  );

  useEffect(() => {
    if (!playing) return;
    let rafId;
    let last = performance.now();

    const tick = (now) => {
      const dt = (now - last) / 1000;
      last = now;
      setCurrentTime((prev) => {
        const next = prev + dt * speed;
        return next > maxDuration ? 0 : next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, speed, maxDuration]);

  const handleViewStateChange = useCallback(({ viewState: next, interactionState }) => {
    if (interactionState?.isDragging || interactionState?.isZooming) {
      setFollowBoat(false);
    }
    setViewState(next);
  }, []);

  const layers = useMemo(() => {
    return [
      new PathLayer({
        id: 'leviata-lap-ghost-track',
        data: trips,
        getPath: (d) => d.path,
        getColor: (d) => [d.color[0], d.color[1], d.color[2], 65],
        widthMinPixels: 2,
        capRounded: true,
        jointRounded: true
      }),
      new TripsLayer({
        id: 'leviata-lap-replay',
        data: trips,
        getPath: (d) => d.path,
        getTimestamps: (d) => d.timestamps,
        getColor: (d) => d.color,
        opacity: 0.95,
        widthMinPixels: 4.5,
        rounded: true,
        trailLength: 45,
        currentTime
      })
    ];
  }, [trips, currentTime]);

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', minHeight: 380 }}>
      <div className="card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
        <span className="card-title">Replay Comparativo de Voltas (TripsLayer)</span>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 11 }}>
          <label style={{ color: '#00f2fe', fontFamily: 'var(--font-mono)' }}>
            Volta A:{' '}
            <select
              value={sessaoA}
              onChange={(e) => { setSessaoA(e.target.value); setCurrentTime(0); setFollowBoat(true); }}
              style={{ background: '#0f172a', color: '#f1f5f9', border: '1px solid #334155', borderRadius: 6, padding: '2px 6px' }}
            >
              <option value="current">Sessão Atual</option>
              {sessoes.map((s) => (
                <option key={s.id} value={s.id}>{s.nome}</option>
              ))}
            </select>
          </label>

          <label style={{ color: '#ff6b00', fontFamily: 'var(--font-mono)' }}>
            Volta B:{' '}
            <select
              value={sessaoB}
              onChange={(e) => { setSessaoB(e.target.value); setCurrentTime(0); }}
              style={{ background: '#0f172a', color: '#f1f5f9', border: '1px solid #334155', borderRadius: 6, padding: '2px 6px' }}
            >
              <option value="">Nenhuma</option>
              {sessoes.map((s) => (
                <option key={s.id} value={s.id}>{s.nome}</option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => {
              setFollowBoat(true);
              if (firstCoord) {
                setViewState((prev) => ({ ...prev, longitude: firstCoord[0], latitude: firstCoord[1], zoom: 14.5 }));
              }
            }}
            title="Centralizar no GPS do barco"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '3px 7px',
              borderRadius: 6,
              border: '1px solid',
              borderColor: followBoat ? 'rgba(0,230,118,0.5)' : 'rgba(255,255,255,0.12)',
              background: followBoat ? 'rgba(0,230,118,0.12)' : 'transparent',
              color: followBoat ? '#00e676' : '#94a3b8',
              cursor: 'pointer'
            }}
          >
            <Crosshair size={12} />
            <span>Seguir</span>
          </button>
        </div>
      </div>

      <div style={{ position: 'relative', flex: 1, minHeight: 280, borderRadius: 8, overflow: 'hidden' }}>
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
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 10, fontFamily: 'var(--font-mono)', fontSize: 11 }}>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '4px 10px', borderRadius: 6, border: '1px solid #334155', background: '#0f172a', color: '#f1f5f9', cursor: 'pointer' }}
        >
          {playing ? <Pause size={13} /> : <Play size={13} />}
          <span>{playing ? 'Pausar' : 'Play'}</span>
        </button>

        <button
          type="button"
          onClick={() => { setPlaying(false); setCurrentTime(0); }}
          style={{ display: 'flex', alignItems: 'center', padding: '4px 8px', borderRadius: 6, border: '1px solid #334155', background: '#0f172a', color: '#94a3b8', cursor: 'pointer' }}
          title="Reiniciar"
        >
          <ArrowsClockwise size={13} />
        </button>

        <input
          type="range"
          min={0}
          max={maxDuration}
          step={0.5}
          value={currentTime}
          onChange={(e) => setCurrentTime(parseFloat(e.target.value))}
          style={{ flex: 1 }}
        />

        <span style={{ minWidth: 80, textAlign: 'right', color: '#cbd5e1', fontVariantNumeric: 'tabular-nums' }}>
          {Math.round(currentTime)}s / {Math.round(maxDuration)}s
        </span>

        <select
          value={speed}
          onChange={(e) => setSpeed(Number(e.target.value))}
          style={{ background: '#0f172a', color: '#f1f5f9', border: '1px solid #334155', borderRadius: 6, padding: '2px 6px' }}
        >
          <option value={1}>1x</option>
          <option value={5}>5x</option>
          <option value={15}>15x</option>
          <option value={30}>30x</option>
        </select>
      </div>
    </div>
  );
}
