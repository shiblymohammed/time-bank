import type { MembershipRecord } from '@/components/people/memberships';
import type { ActivityPoint } from '@/components/shared/dashboard-charts';

export type Field = {
  key: string;
  label: string;
  value?: string;
  options?: string[];
  choices?: { value: string; label: string }[];
  optional?: boolean;
  readOnly?: boolean;
  type?: string;
  pattern?: string;
  min?: string;
  max?: string;
  step?: string;
  minLength?: number;
  maxLength?: number;
};
export type Action = {
  title: string;
  description?: string;
  confirmation?: string;
  /** Text on the confirm button; defaults to "Save". */
  submitLabel?: string;
  fields: Field[];
  submit: (values: Record<string, string>) => Promise<unknown>;
  successMessage?: (result: unknown) => string;
};

export type Organization = {
  id: string;
  code: string;
  name: string;
  district: string;
  type: string;
  status: string;
  branding?: { appDisplayName: string; primaryColor: string; secondaryColor: string };
};

export type Audit = {
  id: string;
  eventType: string;
  actorId?: string;
  organizationId?: string;
  createdAt: string;
  payload: Record<string, unknown>;
};

export type Metrics = {
  totalUsers: number;
  totalOrganizations: number;
  activeOrganizations: number;
  totalUniversalWallets: number;
  totalBalanceCredits: number;
  pendingMemberships: number;
  pendingSuperAdminCount: number;
  pendingSuperAdmins: {
    membershipId: string;
    organizationId: string;
    organizationName: string | null;
    fullName: string | null;
    phoneE164: string | null;
  }[];
  activityTrend?: ActivityPoint[];
};

export type View = {
  memberships: MembershipRecord[];
  events: Audit[];
  metrics: Metrics | null;
  total: number;
};

export const emptyView = (): View => ({
  memberships: [],
  events: [],
  metrics: null,
  total: 0,
});

