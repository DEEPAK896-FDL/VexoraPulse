import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  LocateFixed,
  MapPin,
  Mic,
  ShieldAlert,
  Square,
} from 'lucide-react';
import { CITIES, checkBystanderGeofence } from '../engine';
import type { CityId } from '../engine';
import { BrandLogo } from './BrandLogo';

interface PublicBystanderPageProps {
  onBackToApp: () => void;
}

export const PublicBystanderPage: React.FC<PublicBystanderPageProps> = ({ onBackToApp }) => {
  const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
  const cityParam = (params.get('city') ?? 'coimbatore') as CityId;
  const city = CITIES[cityParam] ?? CITIES.coimbatore;
  const bikeId = params.get('bike') ?? city.riders[0].id;
  const crashCoords = city.defaultCrashCoords;

  const [bystanderCoords, setBystanderCoords] = useState({
    lat: crashCoords.lat + 0.00035,
    lng: crashCoords.lng + 0.0002,
  });
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [photoName, setPhotoName] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);

  const geofence = checkBystanderGeofence(bystanderCoords, crashCoords);

  const handleUseRealGps = () => {
    setGpsStatus(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus('Geolocation is unsupported in this browser. Use Demo controls below.');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBystanderCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setGpsStatus(`Real GPS locked (±${Math.round(pos.coords.accuracy)} m accuracy).`);
        setGpsLoading(false);
        setSubmitted(false);
      },
      (err) => {
        setGpsStatus(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied. You can still test with Demo controls below.'
            : 'Unable to acquire GPS fix. Try Demo controls below.',
        );
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  const handleRecordVoice = async () => {
    setMediaError(null);
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMediaError('Microphone API unavailable in this browser. Photo upload or geofenced SOS still works.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setTimeout(() => {
        if (recorder.state === 'recording') {
          recorder.stop();
          setRecording(false);
        }
      }, 5000);
    } catch {
      setMediaError('Microphone permission denied or unavailable. You can still attach a photo.');
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0D10] text-[#F4F1EA] flex flex-col">
      <div className="h-1.5 w-full vp-hazard-stripe" aria-hidden="true" />
      <header className="border-b border-white/15 px-4 py-3 flex items-center justify-between">
        <BrandLogo theme="dark" compact />
        <button
          type="button"
          onClick={onBackToApp}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/20 text-xs font-semibold hover:bg-white/10 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Open VexoraPulse
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border-2 border-white/20 bg-[#12161C] p-5 space-y-4 shadow-xl">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <div className="font-mono-telemetry text-[10px] uppercase tracking-wider text-[#FFB400]">
                No-Install Bystander SOS
              </div>
              <h1 className="font-display font-bold text-lg">Corroborate Incident</h1>
            </div>
            <div className="text-right font-mono-telemetry text-xs">
              <div className="text-[#F4F1EA] font-bold">{bikeId}</div>
              <div className="text-white/60">{city.name}</div>
            </div>
          </div>

          {/* Primary Real GPS Button */}
          <button
            type="button"
            disabled={gpsLoading}
            onClick={handleUseRealGps}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-md border border-[#FFB400]/60 bg-[#FFB400]/15 text-[#FFB400] font-display font-bold text-xs hover:bg-[#FFB400]/25 disabled:opacity-50 cursor-pointer"
          >
            <LocateFixed className="w-4 h-4" />
            {gpsLoading ? 'Locating GPS...' : 'Use my real GPS'}
          </button>

          {gpsStatus && (
            <div className="p-2 rounded bg-white/5 border border-white/15 text-[11px] font-mono-telemetry text-white/85">
              {gpsStatus}
            </div>
          )}

          {/* Collapsible Demo Controls */}
          <details className="rounded-lg border border-white/15 bg-black/30 p-2.5 text-xs">
            <summary className="cursor-pointer font-mono-telemetry text-[11px] text-white/75 select-none">
              Demo controls (simulate geofence)
            </summary>
            <div className="grid grid-cols-2 gap-2 pt-2.5">
              <button
                type="button"
                onClick={() => {
                  setBystanderCoords({
                    lat: crashCoords.lat + 0.00035,
                    lng: crashCoords.lng + 0.0002,
                  });
                  setGpsStatus(null);
                  setSubmitted(false);
                }}
                className="py-2 px-2.5 rounded-md border border-[#1FD187]/50 bg-[#1FD187]/10 text-[#1FD187] font-semibold cursor-pointer"
              >
                Simulate Inside 150 m
              </button>
              <button
                type="button"
                onClick={() => {
                  setBystanderCoords({
                    lat: crashCoords.lat + 0.0029,
                    lng: crashCoords.lng,
                  });
                  setGpsStatus(null);
                  setSubmitted(false);
                }}
                className="py-2 px-2.5 rounded-md border border-[#FF3B30]/50 bg-[#FF3B30]/10 text-[#FF3B30] font-semibold cursor-pointer"
              >
                Simulate Outside 150 m
              </button>
            </div>
          </details>

          <div
            className={`p-3 rounded-lg border text-xs space-y-1 ${
              geofence.allowed
                ? 'border-[#1FD187]/50 bg-[#1FD187]/10 text-[#1FD187]'
                : 'border-[#FF3B30]/60 bg-[#FF3B30]/15 text-[#FF3B30]'
            }`}
          >
            <div className="flex items-center gap-1.5 font-bold">
              {geofence.allowed ? (
                <MapPin className="w-4 h-4" />
              ) : (
                <ShieldAlert className="w-4 h-4" />
              )}
              <span>{geofence.distanceMeters} m from crash pin</span>
            </div>
            <div className="text-white/85">{geofence.reason}</div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={handleRecordVoice}
              className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-md border font-semibold cursor-pointer ${
                recording
                  ? 'bg-[#FF3B30] text-white border-[#FF3B30]'
                  : 'bg-white/5 text-white border-white/20 hover:bg-white/10'
              }`}
            >
              {recording ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              {recording ? 'Stop (5s)' : '5s Voice Note'}
            </button>

            <label className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-md border border-white/20 bg-white/5 text-white hover:bg-white/10 font-semibold cursor-pointer">
              <Camera className="w-3.5 h-3.5" />
              <span>Attach Photo</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setPhotoName(file.name);
                    setMediaError(null);
                  }
                }}
                className="sr-only"
              />
            </label>
          </div>

          {mediaError && (
            <div className="p-2.5 rounded bg-[#FFB400]/10 border border-[#FFB400]/40 text-xs text-[#FFB400]">
              {mediaError}
            </div>
          )}
          {audioUrl && <audio controls src={audioUrl} className="w-full h-8" />}
          {photoName && (
            <div className="text-xs font-mono-telemetry text-[#1FD187]">
              Attached photo: {photoName}
            </div>
          )}

          <button
            type="button"
            disabled={!geofence.allowed}
            onClick={() => setSubmitted(true)}
            className="w-full py-3 rounded-md bg-[#FFB400] text-[#0B0D10] font-display font-bold text-sm disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            {geofence.allowed ? 'Send Bystander Corroboration' : 'Blocked Outside 150 m Geofence'}
          </button>

          {submitted && geofence.allowed && (
            <div className="flex items-center gap-2 text-xs text-[#1FD187] font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              Bystander corroboration attached to VexoraPulse dispatch.
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default PublicBystanderPage;
