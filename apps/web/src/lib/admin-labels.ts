import type { IconName } from '@/components/shared/icons';
import type { AdminTabId } from '@/lib/admin-workspaces';

export type PageDefinition = {
  id: AdminTabId;
  text: string;
  icon: IconName;
  group: string;
  description: string;
  /** Coordinator-facing wording where the task is narrower than administration. */
  coordinatorText?: string;
  coordinatorDescription?: string;
  centralOnly?: boolean;
  /** Municipality Admins and Super Admins. */
  managersOnly?: boolean;
};

export function activityIcon(eventType: string): IconName {
  if (/^(TIME_CREDIT|CREDIT|WALLET)/.test(eventType)) return 'wallet';
  if (/^SERVICE_REQUEST/.test(eventType)) return 'requests';
  if (/^(ORG_CATALOGUE|GLOBAL_SERVICE|SERVICE_CATALOGUE)/.test(eventType)) return 'catalogue';
  if (/^(ORG|ORGANIZATION)_/.test(eventType)) return 'organizations';
  if (/^MEMBERSHIP/.test(eventType)) return 'memberships';
  return 'audit';
}

/** Words whose capitals a plain "Sentence case" would lose. */
export const LABELS: Record<string, string> = {
  ID_VERIFIED: 'ID verified',
  VOTER_ID: 'Voter ID',
  PAN_CARD: 'PAN card',
  DRIVING_LICENSE: 'Driving licence',
};

export const label = (value: string) =>
  LABELS[value] ??
  value
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/^./, (char) => char.toUpperCase());

export const PAGES: PageDefinition[] = [
  {
    id: 'overview',
    text: 'Overview',
    icon: 'overview',
    group: '',
    description:
      'Monitor participation, organization readiness and review activity across the time bank.',
    centralOnly: true,
  },
  {
    id: 'attention',
    text: 'Needs attention',
    icon: 'requests',
    group: '',
    description: 'Open cases that need staff action in your municipality',
  },
  {
    id: 'organizations',
    text: 'Organizations',
    icon: 'organizations',
    group: 'People & organizations',
    description: 'Organizations, their status and branding',
    coordinatorText: 'My Municipality',
    coordinatorDescription: 'View your municipality and its wards',
  },
  {
    id: 'welcome-slides',
    text: 'Get Started Carousel',
    icon: 'overview',
    group: 'People & organizations',
    description: 'Add, reorder, or show/hide PNG slides on the Flutter app Get Started carousel',
    centralOnly: true,
  },
  {
    id: 'memberships',
    text: 'Memberships',
    icon: 'memberships',
    group: 'People & organizations',
    description: 'Review membership applications, NOCs, roles, and volunteer profiles',
    coordinatorDescription: 'Review applications and member eligibility for your municipality',
  },
  {
    id: 'beneficiaries',
    text: 'Beneficiaries & Caregivers',
    icon: 'users',
    group: 'People & organizations',
    description: 'Manage beneficiary request limits and authorized caregiver access',
  },
  {
    id: 'wards',
    text: 'Wards & Zones',
    icon: 'organizations',
    group: 'People & organizations',
    description: 'Manage municipality wards, NOC signatories, and operational zones',
  },
  {
    id: 'instant-help',
    text: 'Instant help',
    icon: 'lightning',
    group: 'Service delivery',
    description: 'Verify unplanned help and approve time credits',
  },
  {
    id: 'requests',
    text: 'Requests & Matching',
    icon: 'requests',
    group: 'Service delivery',
    description: 'Review help requests and match members with volunteers',
  },
  {
    id: 'community',
    text: 'Community Updates',
    icon: 'organizations',
    group: 'People & organizations',
    description: 'Publish local announcements and moderate community posts',
  },
  {
    id: 'safety',
    text: 'Safety Alerts',
    icon: 'safety',
    group: 'Safety & governance',
    description: 'Respond to safety alerts and visits paused or ended for safety',
  },
  {
    id: 'complaints',
    text: 'Complaints',
    icon: 'complaints',
    group: 'Safety & governance',
    description: 'Handle confidential complaints assigned to your municipality',
  },
  {
    id: 'catalogue',
    text: 'Service Catalogue',
    icon: 'catalogue',
    group: 'Service delivery',
    description: 'Manage services members can offer and request locally',
  },
  {
    id: 'operations',
    text: 'Service Operations',
    icon: 'operations',
    group: 'Service delivery',
    description: 'Track service bookings, completions and the resulting time credits',
  },
  {
    id: 'credits',
    text: 'Time Credits',
    icon: 'wallet',
    group: 'Credits & reporting',
    description: 'Review member wallets, local credit activity and community pools',
  },
  {
    id: 'loyalty',
    text: 'Loyalty & Merchants',
    icon: 'wallet',
    group: 'Credits & reporting',
    description: 'Manage local merchants, offers and community recognition',
  },
  {
    id: 'restrictions',
    text: 'Restrictions',
    icon: 'restrictions',
    group: 'Safety & governance',
    description: 'Review restriction cases, reinstatement requests and appeals',
    coordinatorText: 'Restriction Recommendations',
    coordinatorDescription:
      'Recommend a restriction for Municipality Admin review; recommendations do not take effect until approved',
  },
  {
    id: 'closures',
    text: 'Account Closures',
    icon: 'closures',
    group: 'Safety & governance',
    description:
      'Report deaths or duplicate accounts and recommend what happens to remaining credits',
    coordinatorText: 'Closure Reports',
    coordinatorDescription:
      'Report a death or duplicate account and recommend a credit transfer for admin review',
  },
  {
    id: 'reports',
    text: 'Reports',
    icon: 'reports',
    group: 'Credits & reporting',
    description: 'Figures and downloads for staff, and saved reports for sponsors',
    managersOnly: true,
  },
  {
    id: 'phone-recoveries',
    text: 'Phone Number Changes',
    icon: 'phoneRecovery',
    group: 'Safety & governance',
    description: 'Help members recover an account after losing a phone or SIM',
    coordinatorText: 'Phone Recovery',
    coordinatorDescription:
      'Review lost-phone or SIM recovery cases; higher-risk changes need Super Admin approval',
  },
  {
    id: 'audit',
    text: 'Audit Trail',
    icon: 'audit',
    group: 'Safety & governance',
    description: 'Server-recorded events',
    centralOnly: true,
  },
];

export type GlobalPickerConfig = {
  idPrefix: string;
  icon: IconName;
  title: string;
  description: string;
  ctaLabel: string;
};

export const GLOBAL_PICKER_COPY: Partial<Record<AdminTabId, GlobalPickerConfig>> = {
  attention: {
    idPrefix: 'na',
    icon: 'organizations',
    title: 'Select a municipality to inspect live queues',
    description:
      'Choose an organization below to view its safety alerts, volunteer dispatch, visit reviews, and pending applications.',
    ctaLabel: 'Open queues',
  },
  'instant-help': {
    idPrefix: 'ih',
    icon: 'lightning',
    title: 'Select a municipality to review Instant Help',
    description:
      'Choose an organization below to verify volunteer Instant Help logs, inspect photos and voice notes, and award time credits.',
    ctaLabel: 'Open Instant Help',
  },
  requests: {
    idPrefix: 'req',
    icon: 'requests',
    title: 'Select a municipality for Requests & Matching',
    description:
      'Choose an organization below to review service requests, match volunteers, and monitor active visits.',
    ctaLabel: 'Open requests',
  },
  community: {
    idPrefix: 'cu',
    icon: 'organizations',
    title: 'Select a municipality to manage Community Updates',
    description:
      'Choose an organization below to publish announcements, moderate member posts, organize events, and track monthly impact goals.',
    ctaLabel: 'Open hub',
  },
  safety: {
    idPrefix: 'saf',
    icon: 'safety',
    title: 'Select a municipality to inspect Safety Alerts',
    description:
      'Choose an organization below to monitor emergency-paused visits and record incident follow-ups.',
    ctaLabel: 'Open alerts',
  },
  credits: {
    idPrefix: 'crd',
    icon: 'wallet',
    title: 'Select a municipality to manage Time Credits',
    description:
      'Choose an organization below to manage community donation pools, inspect member wallets, and resolve credit reviews.',
    ctaLabel: 'Open ledger',
  },
  wards: {
    idPrefix: 'wards',
    icon: 'organizations',
    title: 'Select a municipality to manage Wards & Zones',
    description:
      'Choose an organization below to manage its ward directory, NOC signatories, and operational zones.',
    ctaLabel: 'Manage wards',
  },
};
