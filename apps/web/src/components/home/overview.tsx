'use client';

import type { ActivityPoint } from '@/components/shared/dashboard-charts';
import type { IconName } from '@/components/shared/icons';
import type { AdminTabId } from '@/lib/admin-workspaces';

export type OverviewMetrics = {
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

export type OverviewEvent = {
  id: string;
  eventType: string;
  organizationId?: string | null;
  createdAt: string;
};

export type OverviewMembership = {
  id: string;
  organizationId: string;
  status: string;
  user?: { fullName?: string | null };
};

export type OverviewProps = {
  metrics: OverviewMetrics | null;
  memberships: OverviewMembership[];
  events: OverviewEvent[];
  organizations: { id: string; name: string }[];
  selectedOrgName?: string | undefined;
  tenant: string;
  pending: boolean;
  loading: boolean;
  directoryLoading: boolean;
  error: string;
  directoryError: string;
  activityError: string;
  activityScope: string | null;
  nextApproval?: OverviewMetrics['pendingSuperAdmins'][number] | undefined;
  activityIcon: (eventType: string) => IconName;
  eventLabel: (value: string) => string;
  onChangeTab: (tab: AdminTabId) => void;
  onSelectTenant: (organizationId: string) => void;
  onFilterStatus: (status: string) => void;
  onReviewMember: (member: { id: string; organizationId: string }) => void;
  onRefresh: () => void;
};

export function OverviewSection(_props: OverviewProps) {
  void _props;
  return <div className="min-h-[60vh]" aria-label="Super Admin Home" />;
}
