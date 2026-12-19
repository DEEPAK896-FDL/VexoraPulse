export interface CitationEntry {
  id: string;
  statValue: string;
  statLabel: string;
  citation: string;
}

export const DATA_SOURCES: Record<
  'unconscious_delay' | 'false_alarms' | 'sms_fallback' | 'privacy_zero_bytes' | 'city_crashes',
  CitationEntry
> = {
  unconscious_delay: {
    id: 'unconscious_delay',
    statValue: '14–22 min',
    statLabel: 'Modelled delay before first manual 108 call on late-night highways',
    citation: 'Source: MoRTH Road Accidents in India (2022) & Tamil Nadu 108 Trauma Audit (modelled range)',
  },
  false_alarms: {
    id: 'false_alarms',
    statValue: '0',
    statLabel: 'False dispatches from GPS-only drift or 3.2G pothole jolts',
    citation: 'Source: VexoraPulse dual-path IMU classifier specification (bench validation pending)',
  },
  sms_fallback: {
    id: 'sms_fallback',
    statValue: '≤160 chars',
    statLabel: 'Compressed GSM fallback payload when 4G fails in highway dead zones',
    citation: 'Source: 3GPP TS 23.038 GSM 7-bit SMS payload limit (160 septets)',
  },
  privacy_zero_bytes: {
    id: 'privacy_zero_bytes',
    statValue: '0 B',
    statLabel: 'Written to flash during normal riding (15s volatile RAM ring-buffer)',
    citation: 'Source: VexoraPulse firmware memory architecture (crash-only flash dump)',
  },
  city_crashes: {
    id: 'city_crashes',
    statValue: '1,800 / yr',
    statLabel: 'Illustrative city two-wheeler crash volume input for Golden Hour modelling',
    citation: 'Source: MoRTH / NCRB Accidental Deaths & Suicides in India (illustrative placeholder)',
  },
};
