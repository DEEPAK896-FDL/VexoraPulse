import type { CorridorRecord } from './types';

export function computeVehicleProtectionScore(
  corridors: CorridorRecord[],
  hasSupercapBackup: boolean,
  hasHospitalHeartbeat: boolean,
): {
  score: number;
  grade: 'A' | 'B' | 'C';
  factors: { label: string; value: string }[];
} {
  const avgResponse =
    corridors.length > 0
      ? corridors.reduce((acc, c) => acc + c.medianResponseMin, 0) / corridors.length
      : 12;

  let score = 68;
  if (hasSupercapBackup) score += 12;
  if (hasHospitalHeartbeat) score += 10;
  if (avgResponse < 13) score += 6;

  const clamped = Math.min(99, Math.max(40, Math.round(score)));
  const grade = clamped >= 85 ? 'A' : clamped >= 70 ? 'B' : 'C';

  return {
    score: clamped,
    grade,
    factors: [
      { label: 'Crash-only flash dump', value: '0 routine trip bytes logged' },
      { label: '4G + SMS ≤160c cascade', value: hasSupercapBackup ? '+12 pts (supercap active)' : '0 pts' },
      { label: '4h ER heartbeat routing', value: hasHospitalHeartbeat ? '+10 pts' : '0 pts' },
      { label: 'Corridor median response', value: `${avgResponse.toFixed(1)} min (simulated)` },
    ],
  };
}

export function buildCorridorCsv(corridors: CorridorRecord[]): string {
  const headers = [
    'corridor_id',
    'city',
    'corridor_name',
    'lat',
    'lng',
    'incidents_90d_simulated',
    'avg_impact_g',
    'median_response_min',
    'risk_score',
    'primary_hazard',
    'anonymized_flag',
  ];

  const rows = corridors.map((c) => [
    c.id,
    c.city,
    `"${c.corridorName.replace(/"/g, '""')}"`,
    c.coords.lat.toFixed(5),
    c.coords.lng.toFixed(5),
    c.incidentsLast90d,
    c.avgImpactG.toFixed(1),
    c.medianResponseMin.toFixed(1),
    c.riskScore,
    `"${c.primaryHazard.replace(/"/g, '""')}"`,
    'true_no_pii',
  ]);

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

export const CORRIDOR_CSV_FILENAME = 'vexorapulse_corridor_data.csv';
