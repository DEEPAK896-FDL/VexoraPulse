import type {
  BomLineItem,
  GoldenHourBaselineAssumptions,
  ImpactAssumptions,
  RevenueHypothesis,
} from './types';

export const DEFAULT_BASELINE_ASSUMPTIONS: GoldenHourBaselineAssumptions = {
  manualDiscoveryMin: 14,
  manual108CallQueueMin: 4,
  manualAmbulanceDispatchMin: 18,
  wrongHospitalTransferPenaltyMin: 16,
};

export function computeModelledManualBaselineMin(
  assumptions: GoldenHourBaselineAssumptions,
): number {
  return (
    assumptions.manualDiscoveryMin +
    assumptions.manual108CallQueueMin +
    assumptions.manualAmbulanceDispatchMin +
    assumptions.wrongHospitalTransferPenaltyMin
  );
}

export const DEFAULT_IMPACT_ASSUMPTIONS: ImpactAssumptions = {
  annualTwoWheelerCrashesCity: 1800,
  baselineGoldenHourMin: 52,
  vexoraResponseMin: 18,
  fleetAdoptionPercent: 15,
};

export function computeImpactProjection(assumptions: ImpactAssumptions): {
  minutesSavedPerCrash: number;
  coveredCrashesPerYear: number;
  totalHoursSavedPerYear: number;
} {
  const minutesSavedPerCrash = Math.max(
    0,
    assumptions.baselineGoldenHourMin - assumptions.vexoraResponseMin,
  );
  const coveredCrashesPerYear = Math.round(
    (assumptions.annualTwoWheelerCrashesCity * assumptions.fleetAdoptionPercent) / 100,
  );
  const totalHoursSavedPerYear = Math.round((coveredCrashesPerYear * minutesSavedPerCrash) / 60);

  return {
    minutesSavedPerCrash,
    coveredCrashesPerYear,
    totalHoursSavedPerYear,
  };
}

export const PROTOTYPE_BOM: BomLineItem[] = [
  {
    component: 'MCU + BLE SoC',
    spec: 'ESP32-S3 / STM32 + BLE 5.0',
    prototypeCostInr: 680,
    volumeTargetInr: '320–400',
  },
  {
    component: '6-Axis IMU (200Hz)',
    spec: 'ICM-42688-P / BMI270 (±16G)',
    prototypeCostInr: 420,
    volumeTargetInr: '180–240',
  },
  {
    component: '4G LTE Cat-1 + GNSS Module',
    spec: 'SIM7670G / EC200U + active antenna',
    prototypeCostInr: 1450,
    volumeTargetInr: '750–950',
  },
  {
    component: 'Supercapacitor Bank',
    spec: '2 × 2.7V 10F in series (5F, 5.4V max)',
    prototypeCostInr: 480,
    volumeTargetInr: '220–280',
  },
  {
    component: 'Power Stage + IP67 Enclosure',
    spec: '12V->5V buck, 85dB buzzer, handlebar switch, potted ABS',
    prototypeCostInr: 1050,
    volumeTargetInr: '530–630',
  },
];

export const PROTOTYPE_BOM_TOTAL_INR = PROTOTYPE_BOM.reduce(
  (sum, item) => sum + item.prototypeCostInr,
  0,
); // Rs 4,080

export const VOLUME_TARGET_RANGE_INR = 'Rs 2,000–2,500';

export const REVENUE_HYPOTHESES: RevenueHypothesis[] = [
  {
    stream: 'Insurer Co-Funding',
    payer: 'Two-wheeler motor & health insurers',
    unitModel: 'Rs 350–500/rider/yr subsidy against reduced severe-claim payouts',
    pilotStatus: 'pilot hypothesis, to be validated',
    rationale: 'Faster ER arrival aims to lower ICU length-of-stay and disability claims.',
  },
  {
    stream: 'Hospital SaaS',
    payer: 'Private & trust trauma centers',
    unitModel: 'Rs 8,000–15,000/month ER pre-alert & bed-heartbeat console',
    pilotStatus: 'pilot hypothesis, to be validated',
    rationale: 'Pre-arrival severity & ETA allows CT/blood bank prep before wheel-in.',
  },
  {
    stream: 'Fleet Licensing',
    payer: 'Quick-commerce, food delivery & EV 2W fleets',
    unitModel: 'Rs 149/bike/month hardware-as-a-service',
    pilotStatus: 'pilot hypothesis, to be validated',
    rationale: 'Gig-rider duty-of-care compliance without continuous GPS surveillance.',
  },
  {
    stream: 'B2G Corridor Analytics',
    payer: 'State Highway Authority / Smart City SPVs',
    unitModel: 'Annual anonymized black-spot & near-miss corridor feed',
    pilotStatus: 'pilot hypothesis, to be validated',
    rationale: 'Zero-PII crash-vector telemetry highlights road engineering defects.',
  },
];

export const JUDGE_QA_LIMITATIONS = [
  {
    question: 'Why does the supercapacitor only claim ~10s of modem runtime?',
    answer:
      'Two 2.7V 10F supercapacitors in series yield 5F at 5.4V max. Down to a 3.3V modem cutoff, usable energy is 0.5 × 5 × (5.4² − 3.3²) ≈ 45.7 J (~45J). At ~4.2W peak LTE/GSM TX draw, that supports ~10s—enough for one alert transmission, bench-validation required.',
  },
  {
    question: 'How do you get hospital ICU/CT availability without nationwide APIs?',
    answer:
      'Pilot approach: partner hospitals run a lightweight 1-click ER heartbeat toggle (4-hour TTL). If a hospital stops updating, VexoraPulse auto-expires it after 4 hours rather than routing to stale capacity.',
  },
  {
    question: 'Why a bike-mounted sensor instead of a smartphone app?',
    answer:
      'Phones fly out of pockets, run out of battery, or trigger false alarms when dropped. A chassis-mounted 200Hz IMU + supercap stays powered during battery disconnect and measures true vehicle deceleration. Path B detects abrupt high-G impact + immobility (bike-mounted sensor; helmet BLE sensor = future work).',
  },
];
