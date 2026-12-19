export type SelectableRole =
  | 'rider'
  | 'ambulance'
  | 'hospital_er'
  | 'control_room'
  | 'analyst';

export type UserRole = SelectableRole | 'judge';

export interface RoleMeta {
  id: UserRole;
  label: string;
  badge: string;
  description: string;
  allowedTabs: number[];
}

export const ROLE_META: Record<UserRole, RoleMeta> = {
  rider: {
    id: 'rider',
    label: 'Two-Wheeler Rider',
    badge: 'RIDER',
    description: 'Decision Lab, 15s Black-Box Replay, and Bike QR SOS.',
    allowedTabs: [1, 2, 6],
  },
  ambulance: {
    id: 'ambulance',
    label: '108 Ambulance Crew',
    badge: '108 CREW',
    description: 'Severity-matched ER routing and live dispatch lifecycle.',
    allowedTabs: [4, 5],
  },
  hospital_er: {
    id: 'hospital_er',
    label: 'Hospital ER Desk',
    badge: 'ER DESK',
    description: 'Manage Divert/Full overrides, 4h heartbeat, and incoming ETA.',
    allowedTabs: [4, 5],
  },
  control_room: {
    id: 'control_room',
    label: 'State Control Room',
    badge: 'CONTROL ROOM',
    description: 'Full 8-tab command view across detection, cascade, and dispatch.',
    allowedTabs: [1, 2, 3, 4, 5, 6, 7, 8],
  },
  analyst: {
    id: 'analyst',
    label: 'Highway Safety Analyst',
    badge: 'ANALYST',
    description: 'Anonymized black-spot analytics, CSV export, and impact model.',
    allowedTabs: [7, 8],
  },
  judge: {
    id: 'judge',
    label: 'Judge (Demo)',
    badge: 'JUDGE DEMO',
    description: 'Unrestricted demo access to all 8 VexoraPulse modules.',
    allowedTabs: [1, 2, 3, 4, 5, 6, 7, 8],
  },
};

export const SELECTABLE_ROLES: RoleMeta[] = [
  ROLE_META.rider,
  ROLE_META.ambulance,
  ROLE_META.hospital_er,
  ROLE_META.control_room,
  ROLE_META.analyst,
];

export function isTabAllowedForRole(role: UserRole, tabId: number): boolean {
  return ROLE_META[role].allowedTabs.includes(tabId);
}
