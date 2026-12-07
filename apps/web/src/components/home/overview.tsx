'use client';

import dynamic from 'next/dynamic';
import type { ActivityPoint } from '@/components/shared/dashboard-charts';
import { AdminLoading } from '@/components/layout/admin-loading';
import { Icon, type IconName } from '@/components/shared/icons';
import type { AdminTabId } from '@/lib/admin-workspaces';

const ActivityTrend = dynamic(
  () => import('@/components/shared/dashboard-charts').then((module) => module.ActivityTrend),
  { loading: () => <AdminLoading>Loading section.</AdminLoading> },
);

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

export function OverviewSection({
  metrics,
  memberships,
  events,
  organizations,
  selectedOrgName,
  tenant,
  pending,
  loading,
  directoryLoading,
  error,
  directoryError,
  activityError,
  activityScope,
  nextApproval,
  activityIcon,
  eventLabel,
  onChangeTab,
  onSelectTenant,
  onFilterStatus,
  onReviewMember,
  onRefresh,
}: OverviewProps) {
  const nextMember = memberships.find((member) =>
    ['APPLIED', 'PENDING_REVIEW'].includes(member.status),
  );
  const totalPending = metrics
    ? metrics.pendingMemberships + metrics.pendingSuperAdminCount
    : 0;
  const creditBalance = metrics
    ? metrics.totalBalanceCredits.toLocaleString('en-IN', { maximumFractionDigits: 2 })
    : '0';

  const openMembershipsQueue = () => {
    onChangeTab(tenant === 'GLOBAL' ? 'organizations' : 'memberships');
    if (tenant !== 'GLOBAL') onFilterStatus('APPLIED');
  };

  return (
    <div className="ov-dashboard">
      {metrics && (
        <>
          <div className="ov-hero-row" aria-label="Dashboard totals" role="group">
            <button
              type="button"
              className="ov-hero-card"
              data-priority={metrics.pendingMemberships > 0 || undefined}
              onClick={openMembershipsQueue}
              disabled={pending}
            >
              <span className="ov-metric-head">
                <span className="ov-icon"><Icon name="memberships" size={18} /></span>
                <span>Pending memberships</span>
                <Icon name="arrowRight" className="ov-card-arrow" size={16} />
              </span>
              <strong className="ov-metric-value">
                {metrics.pendingMemberships.toLocaleString('en-IN')}
              </strong>
              <span className="ov-metric-detail">
                {tenant === 'GLOBAL'
                  ? 'Choose a municipality to review'
                  : 'Applications awaiting verification'}
              </span>
            </button>

            <section className="ov-hero-card" aria-label="Time credits">
              <span className="ov-metric-head">
                <span className="ov-icon"><Icon name="wallet" size={18} /></span>
                <span>Time credits</span>
              </span>
              <strong className="ov-metric-value">
                {creditBalance}
                <small>hrs</small>
              </strong>
              <span className="ov-metric-detail">
                {metrics.totalUniversalWallets.toLocaleString('en-IN')} wallets in the universal ledger
              </span>
            </section>

            <button
              type="button"
              className="ov-hero-card"
              onClick={() => onChangeTab('organizations')}
              disabled={pending}
            >
              <span className="ov-metric-head">
                <span className="ov-icon"><Icon name="organizations" size={18} /></span>
                <span>Community members</span>
                <Icon name="arrowRight" className="ov-card-arrow" size={16} />
              </span>
              <strong className="ov-metric-value">
                {metrics.totalUsers.toLocaleString('en-IN')}
              </strong>
              <span className="ov-metric-detail">
                {metrics.activeOrganizations.toLocaleString('en-IN')} of{' '}
                {metrics.totalOrganizations.toLocaleString('en-IN')} municipalities active
              </span>
            </button>
          </div>

          <div className="ov-main-row">
            <ActivityTrend points={metrics.activityTrend} />

            <section className="ov-card ov-nr-card" aria-labelledby="ov-queue-title">
              <header className="ov-section-head">
                <div>
                  <h2 id="ov-queue-title">Needs review</h2>
                  <p>{totalPending > 0 ? `${totalPending} awaiting review` : 'No outstanding reviews'}</p>
                </div>
              </header>

              <ul className="ov-review-list">
                <li>
                  <button
                    className="ov-nr-row"
                    type="button"
                    disabled={pending}
                    onClick={() => {
                      if (!nextMember) {
                        openMembershipsQueue();
                        return;
                      }
                      onChangeTab('memberships');
                      onFilterStatus('APPLIED');
                      onReviewMember({ id: nextMember.id, organizationId: nextMember.organizationId });
                    }}
                  >
                    <span className="ov-icon"><Icon name="memberships" size={18} /></span>
                    <span className="ov-review-copy">
                      <strong>Member applications</strong>
                      <small>
                        {nextMember
                          ? nextMember.user?.fullName ?? 'Review next applicant'
                          : 'Open membership queue'}
                      </small>
                    </span>
                    <strong className="ov-review-count">
                      {metrics.pendingMemberships.toLocaleString('en-IN')}
                    </strong>
                  </button>
                </li>
                <li>
                  <button
                    className="ov-nr-row"
                    type="button"
                    disabled={!nextApproval || pending}
                    onClick={() => {
                      if (!nextApproval) return;
                      onSelectTenant(nextApproval.organizationId);
                      onChangeTab('memberships');
                      onReviewMember({
                        id: nextApproval.membershipId,
                        organizationId: nextApproval.organizationId,
                      });
                    }}
                  >
                    <span className="ov-icon"><Icon name="user" size={18} /></span>
                    <span className="ov-review-copy">
                      <strong>Super Admin approvals</strong>
                      <small>
                        {nextApproval
                          ? nextApproval.fullName ?? nextApproval.organizationName ?? 'Review next approver'
                          : 'No pending approvals'}
                      </small>
                    </span>
                    <strong className="ov-review-count">
                      {metrics.pendingSuperAdminCount.toLocaleString('en-IN')}
                    </strong>
                  </button>
                </li>
              </ul>

              <button
                type="button"
                className="ov-pill-btn"
                onClick={openMembershipsQueue}
                disabled={pending}
              >
                Open review queue <Icon name="arrowRight" size={14} />
              </button>
            </section>
          </div>
        </>
      )}

      <section className="ov-card ov-activity-card" aria-labelledby="activity-title">
        <header className="ov-section-head">
          <div>
            <h2 id="activity-title">Recent activity</h2>
            <p>{selectedOrgName ?? (tenant === 'GLOBAL' ? 'All organizations' : 'Selected organization')}</p>
          </div>
          <button type="button" className="ov-pill-btn" onClick={() => onChangeTab('audit')}>
            See all <Icon name="arrowRight" size={14} />
          </button>
        </header>
        {activityScope !== tenant || loading ? (
          <AdminLoading>
            {events.length ? 'Refreshing recent activity…' : 'Loading recent activity…'}
          </AdminLoading>
        ) : activityError ? (
          <div className="ov-feed-state" data-accent="warning">
            <Icon name="complaints" size={17} />
            <p role="alert">
              {activityError} {events.length > 0 && 'Showing the last loaded events.'}
            </p>
            {!directoryError && !error && (
              <button
                type="button"
                className="ov-pill-btn"
                onClick={onRefresh}
                disabled={directoryLoading || pending}
              >
                Try again
              </button>
            )}
          </div>
        ) : (
          events.length === 0 && (
            <div className="ov-feed-state">
              <Icon name="inbox" size={17} />
              <p>No recent activity in this scope.</p>
            </div>
          )
        )}
        {activityScope === tenant && events.length > 0 && (
          <ol className="ov-activity-list" role="list">
            {events.slice(0, 6).map((event) => {
              const icon = activityIcon(event.eventType);
              const when = new Date(event.createdAt);
              const organizationName =
                tenant === 'GLOBAL' && event.organizationId
                  ? organizations.find((organization) => organization.id === event.organizationId)?.name
                  : undefined;
              return (
                <li key={event.id} data-accent={icon}>
                  <span className="ov-activity-icon"><Icon name={icon} size={15} /></span>
                  <span className="ov-activity-copy">
                    <strong>{eventLabel(event.eventType)}</strong>
                    <small>{organizationName ?? when.toLocaleDateString('en-IN', { dateStyle: 'medium' })}</small>
                  </span>
                  <time dateTime={event.createdAt}>
                    {organizationName && `${when.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · `}
                    {when.toLocaleTimeString('en-IN', { timeStyle: 'short' })}
                  </time>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
