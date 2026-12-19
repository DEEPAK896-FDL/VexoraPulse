import React, { useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Camera, CheckCircle2, MapPin, Mic, ShieldAlert, Square } from 'lucide-react';
import { checkBystanderGeofence } from '../engine';
import { useVexoraStore } from '../store/useVexoraStore';

export const BystanderQRTab: React.FC = () => {
  const { bikeId, cityId, crashCoords, bystanderCoords, setBystanderCoords } = useVexoraStore();

  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [photoName, setPhotoName] = useState<string | null>(null);
  const [sosSubmitted, setSosSubmitted] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);

  const geofence = checkBystanderGeofence(bystanderCoords, crashCoords);
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const qrPayload = `${origin}/sos?bike=${encodeURIComponent(bikeId)}&city=${cityId}`;

  const moveInside50m = () => {
    setBystanderCoords({
      lat: crashCoords.lat + 0.00035,
      lng: crashCoords.lng + 0.0002,
    });
    setSosSubmitted(false);
  };

  const moveOutside320m = () => {
    setBystanderCoords({
      lat: crashCoords.lat + 0.0029,
      lng: crashCoords.lng,
    });
    setSosSubmitted(false);
  };

  const handleRecordVoice = async () => {
    setMediaError(null);
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMediaError('Microphone API unavailable in this browser context. You can still attach a photo or submit text.');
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
      setMediaError(
        'Microphone permission denied or no mic found. Graceful fallback: photo upload or geofenced SOS still works.',
      );
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhotoName(file.name);
      setMediaError(null);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      {/* Bike Sticker QR */}
      <div className="rounded-lg border border-white/15 bg-white/[0.03] p-3 flex items-center gap-3">
        <div className="p-2 rounded bg-[#F4F1EA] shrink-0">
          <QRCodeSVG value={qrPayload} size={76} bgColor="#F4F1EA" fgColor="#0B0D10" />
        </div>
        <div className="min-w-0 space-y-1">
          <div className="font-display font-bold text-sm text-[#FFB400]">
            VexoraPulse Bike Sticker QR
          </div>
          <div className="font-mono-telemetry text-[10px] text-white/70 break-all">
            <a
              href={qrPayload}
              target="_blank"
              rel="noreferrer"
              className="underline decoration-[#FFB400]/60 hover:text-[#FFB400]"
            >
              {qrPayload}
            </a>
          </div>
          <div className="text-[11px] text-white/60">
            No-install bystander web flow. Drag the &ldquo;BYSTANDER&rdquo; pin on the map or use
            the test buttons below.
          </div>
        </div>
      </div>

      {/* Geofence Quick Test Controls */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={moveInside50m}
          className="py-2 px-2.5 rounded-md border border-[#1FD187]/50 bg-[#1FD187]/10 text-[#1FD187] font-semibold hover:bg-[#1FD187]/20 transition-colors cursor-pointer"
        >
          Pin Inside 150 m (~45 m)
        </button>
        <button
          type="button"
          onClick={moveOutside320m}
          className="py-2 px-2.5 rounded-md border border-[#FF3B30]/50 bg-[#FF3B30]/10 text-[#FF3B30] font-semibold hover:bg-[#FF3B30]/20 transition-colors cursor-pointer"
        >
          Pin Outside 150 m (~320 m)
        </button>
      </div>

      {/* Phone-Frame No-Install Web Flow */}
      <div className="mx-auto max-w-[310px] rounded-[24px] border-2 border-white/25 bg-[#0B0D10] p-4 shadow-2xl space-y-3">
        <div className="w-14 h-1 rounded-full bg-white/20 mx-auto" />
        <div className="flex items-center justify-between border-b border-white/10 pb-2">
          <span className="font-display font-bold text-xs text-[#FFB400]">
            VexoraPulse · Bystander SOS
          </span>
          <span className="font-mono-telemetry text-[10px] text-white/60">{bikeId}</span>
        </div>

        {/* Geofence Check */}
        <div
          className={`p-2.5 rounded-lg border space-y-1 ${
            geofence.allowed
              ? 'border-[#1FD187]/50 bg-[#1FD187]/10 text-[#1FD187]'
              : 'border-[#FF3B30]/60 bg-[#FF3B30]/15 text-[#FF3B30]'
          }`}
        >
          <div className="flex items-center gap-1.5 font-bold">
            {geofence.allowed ? (
              <MapPin className="w-3.5 h-3.5" />
            ) : (
              <ShieldAlert className="w-3.5 h-3.5" />
            )}
            <span>{geofence.distanceMeters} m from crash pin</span>
          </div>
          <div className="text-[11px] text-white/85">{geofence.reason}</div>
        </div>

        {/* 5s Voice Recording + Photo Upload */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleRecordVoice}
            className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-md border font-semibold cursor-pointer ${
              recording
                ? 'bg-[#FF3B30] text-white border-[#FF3B30]'
                : 'bg-white/5 text-white border-white/20 hover:bg-white/10'
            }`}
          >
            {recording ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            {recording ? 'Stop (5s)' : '5s Voice Note'}
          </button>

          <label className="inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-md border border-white/20 bg-white/5 text-white hover:bg-white/10 font-semibold cursor-pointer">
            <Camera className="w-3.5 h-3.5" />
            <span>Photo</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoChange}
              className="sr-only"
            />
          </label>
        </div>

        {mediaError && (
          <div className="p-2 rounded bg-[#FFB400]/10 border border-[#FFB400]/40 text-[11px] text-[#FFB400]">
            {mediaError}
          </div>
        )}
        {audioUrl && (
          <audio controls src={audioUrl} className="w-full h-8" aria-label="Recorded voice note" />
        )}
        {photoName && (
          <div className="text-[11px] font-mono-telemetry text-[#1FD187]">
            Attached photo: {photoName}
          </div>
        )}

        <button
          type="button"
          disabled={!geofence.allowed}
          onClick={() => setSosSubmitted(true)}
          className="w-full py-2.5 rounded-md bg-[#FFB400] text-[#0B0D10] font-display font-bold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          {geofence.allowed ? 'Send Bystander Corroboration' : 'Blocked Outside 150 m Geofence'}
        </button>

        {sosSubmitted && geofence.allowed && (
          <div className="flex items-center gap-1.5 text-[11px] text-[#1FD187] font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Bystander corroboration attached to incident.
          </div>
        )}
      </div>
    </div>
  );
};
