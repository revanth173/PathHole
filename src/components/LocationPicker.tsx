import { useState } from 'react';
import { Crosshair, MapPin, Navigation } from 'lucide-react';
import { Coordinates } from '../types';
import { formatCoords } from '../utils/formatters';

interface LocationPickerProps {
  coordinates: Coordinates;
  onChange: (next: Coordinates) => void;
  onManualNote?: (note: string) => void;
}

const REGION_BOUNDS = {
  minLat: 20.69,
  maxLat: 20.84,
  minLng: 78.55,
  maxLng: 78.82,
};

const QUICK_VILLAGE_PINS = [
  { name: 'Sevagram', lat: 20.7351, lng: 78.6538 },
  { name: 'Paunar', lat: 20.7884, lng: 78.6741 },
  { name: 'Nalwadi', lat: 20.7429, lng: 78.6012 },
  { name: 'Borgaon', lat: 20.7512, lng: 78.6105 },
  { name: 'Salod', lat: 20.7126, lng: 78.5792 },
  { name: 'Kelzar', lat: 20.8195, lng: 78.7982 },
];

export function LocationPicker({
  coordinates,
  onChange,
}: LocationPickerProps) {
  const [locating, setLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [manualMode, setManualMode] = useState(
    coordinates.source === 'MANUAL'
  );

  const captureGps = () => {
    if (!navigator.geolocation) {
      setManualMode(true);
      setGeoMessage(
        'Browser geolocation is unavailable. Enter coordinates manually or click a point on the grid.'
      );
      return;
    }

    setLocating(true);
    setGeoMessage(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        setManualMode(false);
        onChange({
          lat: Number(position.coords.latitude.toFixed(4)),
          lng: Number(position.coords.longitude.toFixed(4)),
          source: 'GPS',
        });
        setGeoMessage('GPS coordinates captured from your device.');
      },
      () => {
        setLocating(false);
        setManualMode(true);
        setGeoMessage(
          'Location permission denied or unavailable. Switched to manual coordinate entry.'
        );
      },
      { enableHighAccuracy: true, timeout: 7000 }
    );
  };

  const clampLat = (val: number) =>
    Math.min(Math.max(val, -90), 90);
  const clampLng = (val: number) =>
    Math.min(Math.max(val, -180), 180);

  const pinLeftPct = Math.min(
    94,
    Math.max(
      6,
      ((coordinates.lng - REGION_BOUNDS.minLng) /
        (REGION_BOUNDS.maxLng - REGION_BOUNDS.minLng)) *
        100
    )
  );
  const pinTopPct = Math.min(
    92,
    Math.max(
      8,
      100 -
        ((coordinates.lat - REGION_BOUNDS.minLat) /
          (REGION_BOUNDS.maxLat - REGION_BOUNDS.minLat)) *
          100
    )
  );

  const handleGridClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xRatio = (e.clientX - rect.left) / rect.width;
    const yRatio = (e.clientY - rect.top) / rect.height;
    const lng =
      REGION_BOUNDS.minLng +
      xRatio * (REGION_BOUNDS.maxLng - REGION_BOUNDS.minLng);
    const lat =
      REGION_BOUNDS.maxLat -
      yRatio * (REGION_BOUNDS.maxLat - REGION_BOUNDS.minLat);
    setManualMode(true);
    onChange({
      lat: Number(lat.toFixed(4)),
      lng: Number(lng.toFixed(4)),
      source: 'MANUAL',
    });
    setGeoMessage('Manual pin dropped on Panchayat coordinate grid.');
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-slate-800">
          Location Coordinates ({coordinates.source})
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={captureGps}
            disabled={locating}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#142B49] text-white text-xs font-medium hover:bg-[#0F2138] disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            <Navigation className="w-3.5 h-3.5" />
            {locating ? 'Capturing GPS...' : 'Capture GPS Location'}
          </button>
          <button
            type="button"
            onClick={() => setManualMode((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Crosshair className="w-3.5 h-3.5" />
            {manualMode ? 'Hide Manual Inputs' : 'Enter Manually'}
          </button>
        </div>
      </div>

      {geoMessage && (
        <p className="text-xs text-slate-600 bg-slate-100 border border-slate-200 rounded-md px-3 py-2">
          {geoMessage}
        </p>
      )}

      <div
        onClick={handleGridClick}
        role="button"
        tabIndex={0}
        aria-label="Interactive village road coordinate selector"
        onKeyDown={(e) => {
          if (e.key === 'Enter') setManualMode(true);
        }}
        className="relative h-52 rounded-lg border border-slate-200 bg-slate-100 overflow-hidden cursor-crosshair select-none"
      >
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              'linear-gradient(to right, #cbd5e1 1px, transparent 1px), linear-gradient(to bottom, #cbd5e1 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />

        {/* Road corridor reference lines */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <path
            d="M 8 78 Q 42 54 92 22"
            fill="none"
            stroke="#94a3b8"
            strokeWidth="0.9"
            strokeDasharray="2 1.5"
          />
          <path
            d="M 15 20 Q 48 52 72 86"
            fill="none"
            stroke="#cbd5e1"
            strokeWidth="0.8"
          />
        </svg>

        {QUICK_VILLAGE_PINS.map((vp) => {
          const left =
            ((vp.lng - REGION_BOUNDS.minLng) /
              (REGION_BOUNDS.maxLng - REGION_BOUNDS.minLng)) *
            100;
          const top =
            100 -
            ((vp.lat - REGION_BOUNDS.minLat) /
              (REGION_BOUNDS.maxLat - REGION_BOUNDS.minLat)) *
              100;
          return (
            <button
              key={vp.name}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange({ lat: vp.lat, lng: vp.lng, source: 'MANUAL' });
                setGeoMessage(`Selected ${vp.name} Panchayat reference marker.`);
              }}
              style={{ left: `${left}%`, top: `${top}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[11px] font-medium text-slate-600 bg-white/90 border border-slate-300 px-1.5 py-0.5 rounded hover:border-[#142B49] hover:text-[#142B49]"
            >
              {vp.name}
            </button>
          );
        })}

        <div
          style={{ left: `${pinLeftPct}%`, top: `${pinTopPct}%` }}
          className="absolute -translate-x-1/2 -translate-y-full pointer-events-none flex flex-col items-center"
        >
          <div className="px-2 py-0.5 rounded bg-[#142B49] text-white text-[11px] font-mono tabular-nums mb-1 whitespace-nowrap">
            {formatCoords(coordinates.lat, coordinates.lng)}
          </div>
          <MapPin className="w-6 h-6 text-[#F59E0B] fill-[#142B49]" />
        </div>
      </div>

      {manualMode && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-lg border border-slate-200 bg-slate-50">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Latitude (° N)
            </label>
            <input
              type="number"
              step="0.0001"
              value={coordinates.lat}
              onChange={(e) =>
                onChange({
                  ...coordinates,
                  lat: clampLat(Number(e.target.value) || 0),
                  source: 'MANUAL',
                })
              }
              className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-md font-mono text-sm tabular-nums text-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Longitude (° E)
            </label>
            <input
              type="number"
              step="0.0001"
              value={coordinates.lng}
              onChange={(e) =>
                onChange({
                  ...coordinates,
                  lng: clampLng(Number(e.target.value) || 0),
                  source: 'MANUAL',
                })
              }
              className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-md font-mono text-sm tabular-nums text-slate-900"
            />
          </div>
        </div>
      )}
    </div>
  );
}
