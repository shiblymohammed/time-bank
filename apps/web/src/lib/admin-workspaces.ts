import type { IconName } from '@/components/shared/icons';

export type AdminTabId =
  | 'overview'
  | 'attention'
  | 'organizations'
  | 'memberships'
  | 'skills'
  | 'beneficiaries'
  | 'wards'
  | 'instant-help'
  | 'requests'
  | 'community'
  | 'safety'
  | 'complaints'
  | 'catalogue'
  | 'operations'
  | 'credits'
  | 'restrictions'
  | 'closures'
  | 'reports'
  | 'loyalty'
  | 'phone-recoveries'
  | 'welcome-slides'
  | 'audit';

export type WorkspaceId =
  | 'home'
  | 'people'
  | 'requests'
  | 'catalogue'
  | 'community'
  | 'credits'
  | 'safety'
  | 'system';

export type WorkspaceGroup = '' | 'Operations' | 'Governance';

export interface WorkspaceDefinition {
  id: WorkspaceId;
  label: string;
  coordinatorLabel?: string;
  description: string;
  coordinatorDescription?: string;
  icon: IconName;
  group: WorkspaceGroup;
  tabs: AdminTabId[];
}

export const WORKSPACE_GROUPS: WorkspaceGroup[] = ['', 'Operations', 'Governance'];

export const WORKSPACES: WorkspaceDefinition[] = [
  {
    id: 'home',
    label: 'Home',
    description: 'Priority action queue and platform-wide activity overview.',
    coordinatorDescription: 'Open cases and daily priority work in your municipality.',
    icon: 'overview',
    group: '',
    tabs: ['overview', 'attention'],
  },
  {
    id: 'people',
    label: 'People & Wards',
    description: 'Members, beneficiary eligibility, wards, zones, and phone recovery.',
    icon: 'memberships',
    group: 'Operations',
    tabs: ['memberships', 'beneficiaries', 'wards', 'phone-recoveries'],
  },
  {
    id: 'requests',
    label: 'Help & Requests',
    description: 'Review help requests, match volunteers, and approve instant help time credits.',
    icon: 'requests',
    group: 'Operations',
    tabs: ['requests', 'instant-help'],
  },
  {
    id: 'catalogue',
    label: 'Service Catalogue',
    description: 'Manage services members can offer and request, cover photos, and proposals.',
    icon: 'catalogue',
    group: 'Operations',
    tabs: ['catalogue'],
  },
  {
    id: 'community',
    label: 'Community & Shops',
    description: 'Announcements, community events, moderation, local merchants, and rewards.',
    icon: 'wallet',
    group: 'Operations',
    tabs: ['community', 'loyalty'],
  },
  {
    id: 'credits',
    label: 'Credits & Reports',
    description: 'Member wallets, community donation pools, credit reviews, and analytics reports.',
    icon: 'reports',
    group: 'Governance',
    tabs: ['credits', 'reports'],
  },
  {
    id: 'safety',
    label: 'Safety & Cases',
    description: 'Respond to safety alerts, confidential complaints, restrictions, and closures.',
    icon: 'safety',
    group: 'Governance',
    tabs: ['safety', 'complaints', 'restrictions', 'closures'],
  },
  {
    id: 'system',
    label: 'System',
    coordinatorLabel: 'My Municipality',
    description: 'Organizations, wards, branding, and server audit trail.',
    coordinatorDescription: 'View your municipality details and manage wards.',
    icon: 'organizations',
    group: 'Governance',
    tabs: ['organizations', 'welcome-slides', 'audit'],
  },
];

export const SUBTAB_LABELS: Partial<Record<AdminTabId, { label: string; coordinatorLabel?: string }>> = {
  overview: { label: 'Overview' },
  attention: { label: 'Action Queue' },
  memberships: { label: 'Members' },
  skills: { label: 'Skill Reviews' },
  beneficiaries: { label: 'Beneficiaries' },
  wards: { label: 'Wards & Zones' },
  operations: { label: 'Service Operations' },
  'phone-recoveries': { label: 'Phone Recovery' },
  requests: { label: 'Requests & Matching' },
  'instant-help': { label: 'Instant Help' },
  catalogue: { label: 'Services' },
  community: { label: 'Community & Events' },
  loyalty: { label: 'Merchants & Loyalty' },
  credits: { label: 'Time Credits' },
  reports: { label: 'Reports' },
  safety: { label: 'Safety Alerts' },
  complaints: { label: 'Complaints' },
  restrictions: { label: 'Restrictions', coordinatorLabel: 'Recommendations' },
  closures: { label: 'Account Closures', coordinatorLabel: 'Closure Reports' },
  organizations: { label: 'Organizations & Wards', coordinatorLabel: 'Municipality & Wards' },
  audit: { label: 'Audit Trail' },
};

export function workspaceForTab(tab: AdminTabId): WorkspaceDefinition {
  return WORKSPACES.find((workspace) => workspace.tabs.includes(tab)) ?? WORKSPACES[0]!;
}
