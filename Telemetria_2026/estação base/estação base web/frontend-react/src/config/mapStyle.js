import { addProtocol, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { Protocol } from 'pmtiles';

let protocolRegistered = false;

export function ensurePmtilesProtocol() {
  if (protocolRegistered) return;
  setWorkerUrl(workerUrl);
  const protocol = new Protocol();
  addProtocol('pmtiles', protocol.tile);
  protocolRegistered = true;
}

export const RACE_CENTER = {
  longitude: -41.81782266355955,
  latitude: -22.41548354710283,
  zoom: 13.4,
  pitch: 0,
  bearing: 0
};

export function getOfflineMapStyle(lat = -22.41548354710283) {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const fileName = lat > -12 ? 'raia_manaus.pmtiles' : 'raia_imboassica.pmtiles';
  const pmtilesUrl = `pmtiles://${origin}/tiles/${fileName}`;

  return {
    version: 8,
    name: 'Leviata Naval Offline',
    sources: {
      protomaps: {
        type: 'vector',
        url: pmtilesUrl,
        attribution: 'OpenStreetMap / Protomaps (Offline)'
      }
    },
    layers: [
      {
        id: 'background',
        type: 'background',
        paint: {
          'background-color': '#0b1120'
        }
      },
      {
        id: 'earth',
        type: 'fill',
        source: 'protomaps',
        'source-layer': 'earth',
        paint: {
          'fill-color': '#131c31'
        }
      },
      {
        id: 'landcover',
        type: 'fill',
        source: 'protomaps',
        'source-layer': 'landcover',
        paint: {
          'fill-color': '#11222e',
          'fill-opacity': 0.55
        }
      },
      {
        id: 'landuse_park',
        type: 'fill',
        source: 'protomaps',
        'source-layer': 'landuse',
        filter: ['in', ['get', 'kind'], ['literal', ['park', 'forest', 'grass', 'wetland', 'nature_reserve']]],
        paint: {
          'fill-color': '#0f2928',
          'fill-opacity': 0.65
        }
      },
      {
        id: 'water',
        type: 'fill',
        source: 'protomaps',
        'source-layer': 'water',
        paint: {
          'fill-color': '#082f49'
        }
      },
      {
        id: 'water_outline',
        type: 'line',
        source: 'protomaps',
        'source-layer': 'water',
        paint: {
          'line-color': '#0284c7',
          'line-width': 1.4,
          'line-opacity': 0.85
        }
      },
      {
        id: 'roads_minor',
        type: 'line',
        source: 'protomaps',
        'source-layer': 'roads',
        filter: ['!', ['in', ['get', 'kind'], ['literal', ['highway', 'major_road']]]],
        paint: {
          'line-color': '#23314d',
          'line-width': 1.1
        }
      },
      {
        id: 'roads_major',
        type: 'line',
        source: 'protomaps',
        'source-layer': 'roads',
        filter: ['in', ['get', 'kind'], ['literal', ['highway', 'major_road']]],
        paint: {
          'line-color': '#38bdf8',
          'line-opacity': 0.35,
          'line-width': 2.0
        }
      },
      {
        id: 'buildings',
        type: 'fill',
        source: 'protomaps',
        'source-layer': 'buildings',
        minzoom: 13,
        paint: {
          'fill-color': '#1e293b',
          'fill-opacity': 0.75
        }
      }
    ]
  };
}
