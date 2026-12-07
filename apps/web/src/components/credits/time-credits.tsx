'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { backend, ApiError } from '@/lib/api';
import type { Action, Field } from '@/lib/admin-types';
import {
  canResolveReview,
  creditAmount,
  creditLabel,
  creditPermissions,
  creditRetryBody,
  type CreditReview,
} from '@/lib/credit-utils';
import { indiaTime } from '@/lib/request-utils';
import { Icon } from '@/components/shared/icons';

type Pool = {
  id: string;
  name: string;
  balanceCredits: number;
  organization: { id: string; name: string };
};
type Entry = {
  id: string;
  amount: string;
  balance_after: string;
  frozen_delta: string;
  held: boolean;
  tx_type: string;
  created_at: string;
  request_number?: string | null;
  reviewable_amount: string;
};
type History = { data: Entry[]; total: number };
type Member = {
  id: string;
  userId: string;
  membershipNumber?: string | null;
  user?: { phoneE164: string; fullName?: string | null };
};
type Wallet = {
  status: string;
  accountStatus: string;
  restricted: boolean;
  balanceCredits: number;
  frozenCredits: number;
  releasableCredits: number;
};
type Funding = {
  requestNumber: string;
  status: string;
  verifiedCredits: number;
  funding: { amount: number; source: string; createdAt: string } | null;
};
type Transfer = {
  source_entry_id: string;
  amount: string;
  created_at: string;
  review_organization_id: string;
  organization_name: string;
  recipient_label: string;
};
type Props = {
  organizationId: string;
  userId: string;
  roles: string[];
  isGlobal: boolean;
  revision: number;
  pending: boolean;
  openAction: (action: Action) => void;
  onExpired: () => void;
};

function useCreditData<T>(path: string | null, version: string, onExpired: () => void) {
  const expiry = useRef(onExpired);
  useEffect(() => {
    expiry.current = onExpired;
  }, [onExpired]);
  const [state, setState] = useState<{
    path: string;
    version: string;
    data?: T;
    error?: string;
  } | null>(null);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    backend<T>(path, 'GET', undefined, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setState({ path, version, data });
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        if (cause instanceof ApiError && cause.status === 401) expiry.current();
        setState({
          path,
          version,
          error: cause instanceof Error ? cause.message : 'Unable to load credits.',
        });
      });
    return () => controller.abort();
  }, [path, version]);
  const current = state?.path === path && state.version === version ? state : null;
  return { data: current?.data ?? null, error: current?.error ?? '', loading: !!path && !current };
}

const kind = (value: string) =>
  ({
    SERVICE_EARNED: 'Service earning',
    DONATION_SENT: 'Donation given',
    DONATION_RECEIVED: 'Donation received',
    ASSISTANCE_SPENT: 'Assistance funded',
    REQUEST_RESERVED: 'Credits reserved for a request',
    REQUEST_RESERVE_APPLIED: 'Reserved credits applied',
    REQUEST_CREDITS_SPENT: 'Verified help paid from reservation',
    REQUEST_RESERVE_RELEASED: 'Unused request credits returned',
    FRAUD_HELD: 'Moved to review hold',
    FRAUD_RELEASED: 'Review hold released',
    FROZEN_RELEASED: 'Frozen earnings released',
    CREDIT_CORRECTED: 'Credit correction',
    ESTATE_SENT: 'Passed to nominee',
    ESTATE_RECEIVED: 'Received as nominee',
  })[value] ?? 'Credit movement';
const reason: Field = {
  key: 'reason',
  label: 'Reason',
  type: 'textarea',
  minLength: 5,
  maxLength: 1000,
};
const amountField = (maximum: number): Field => ({
  key: 'amount',
  label: 'Credits',
  type: 'number',
  min: '0.01',
  max: String(Math.min(1000, maximum)),
  step: '0.01',
});
const memberLabel = (member: Member) =>
  member.user?.fullName?.trim() || member.user?.phoneE164 || member.membershipNumber || 'Member';
const reviewMemberLabel = (review: CreditReview) =>
  review.subject_user_id
    ? review.member_name || review.member_phone || review.membership_number || 'Member wallet'
    : review.pool_name || review.member_name || review.member_phone || review.membership_number || 'Member wallet';

function Feedback({ error, loading }: { error: string; loading: boolean }) {
  return (
    <>
      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
      {loading && (
        <p className="loading-line" role="status">
          Loading credits…
        </p>
      )}
    </>
  );
}
function Pages({
  page,
  total,
  setPage,
  pending,
}: {
  page: number;
  total: number;
  setPage: (page: number) => void;
  pending: boolean;
}) {
  return (
    <div className="pagination">
      <button
        className="btn btn-secondary"
        disabled={pending || page <= 1}
        onClick={() => setPage(page - 1)}
      >
        Previous
      </button>
      <span>
        Page {page} · {total} records
      </span>
      <button
        className="btn btn-secondary"
        disabled={pending || page * 10 >= total}
        onClick={() => setPage(page + 1)}
      >
        Next
      </button>
    </div>
  );
}

function Ledger({
  data,
  pending,
  own,
  openReview,
}: {
  data: Entry[];
  pending: boolean;
  own?: boolean;
  openReview: (entry: Entry) => void;
}) {
  return (
    <div className="table-container glass-panel">
      <table className="custom-table">
        <caption className="sr-only">Credit transaction history</caption>
        <thead>
          <tr>
            <th>Date (IST)</th>
            <th>Activity</th>
            <th>Credits</th>
            <th>Available after</th>
            <th>Review</th>
          </tr>
        </thead>
        <tbody>
          {data.map((entry) => (
            <tr key={entry.id}>
              <td>{indiaTime(entry.created_at)}</td>
              <td>
                {kind(entry.tx_type)}
                {entry.request_number && <div className="help-text">{entry.request_number}</div>}
                {entry.held && (
                  <div className="help-text">
                    {entry.tx_type === 'CREDIT_CORRECTED'
                      ? 'Deducted from frozen credits'
                      : 'Recorded in frozen credits'}
                  </div>
                )}
              </td>
              <td>
                {Number(entry.amount) > 0 ? '+' : ''}
                {creditLabel(entry.amount)}
              </td>
              <td>{creditLabel(entry.balance_after)}</td>
              <td>
                {['SERVICE_EARNED', 'DONATION_RECEIVED'].includes(entry.tx_type) &&
                Number(entry.reviewable_amount) > 0 ? (
                  <button
                    className="btn btn-secondary"
                    disabled={pending || own}
                    onClick={() => openReview(entry)}
                  >
                    Open review
                  </button>
                ) : (
                  '—'
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!data.length && (
        <p className="empty-state">No credit transactions in this organization yet.</p>
      )}
    </div>
  );
}

export function TimeCredits({
  organizationId,
  theme,
  userId,
  roles,
  isGlobal,
  revision,
  pending,
  openAction,
  onExpired,
}: Props & { theme: 'light' | 'dark' }) {
  const [section, setSection] = useState<'pools' | 'wallets' | 'reviews'>('pools');
  const [refresh, setRefresh] = useState(0);
  const version = `${revision}:${refresh}`;
  const base = `/organizations/${organizationId}`;
  const permissions = creditPermissions(roles, isGlobal);
  const [poolId, setPoolId] = useState('');
  const [poolPage, setPoolPage] = useState(1);
  const pools = useCreditData<{ data: Pool[] }>('/donation-pools', version, onExpired);
  const localPools =
    pools.data?.data.filter((pool) => pool.organization.id === organizationId) ?? [];
  const selectedPool = localPools.find((pool) => pool.id === poolId);
  const poolHistory = useCreditData<
    History & { balance_credits: string; frozen_credits: string; status: string }
  >(
    section === 'pools' && selectedPool
      ? `${base}/donation-pools/${poolId}/transactions?page=${poolPage}&limit=10`
      : null,
    version,
    onExpired,
  );
  const [requestPage, setRequestPage] = useState(1);
  const [requestId, setRequestId] = useState('');
  const completed = useCreditData<{
    data: {
      id: string;
      requestNumber: string;
      serviceCatalog?: { customLabelEn?: string; globalService?: { nameEn: string } };
    }[];
    total: number;
  }>(
    section === 'pools' && selectedPool
      ? `${base}/requests?status=COMPLETED&page=${requestPage}&limit=10`
      : null,
    version,
    onExpired,
  );
  const funding = useCreditData<Funding>(
    section === 'pools' && selectedPool && requestId
      ? `${base}/requests/${requestId}/credit-funding`
      : null,
    version,
    onExpired,
  );
  const [search, setSearch] = useState('');
  const [memberPage, setMemberPage] = useState(1);
  const [member, setMember] = useState<Member | null>(null);
  const closeWalletDialog = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!member) return;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeWalletDialog.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMember(null);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = oldOverflow;
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [member]);
  const [walletPage, setWalletPage] = useState(1);
  const members = useCreditData<{ memberships: Member[]; total: number }>(
    `${base}/memberships?status=APPROVED&search=${encodeURIComponent(search)}&limit=10&offset=${(memberPage - 1) * 10}`,
    version,
    onExpired,
  );
  const walletHistory = useCreditData<History & { wallet: Wallet | null }>(
    member
      ? `${base}/wallets/${member.userId}/transactions?page=${walletPage}&limit=10`
      : null,
    version,
    onExpired,
  );
  const [reviewPage, setReviewPage] = useState(1);
  const reviews = useCreditData<{ data: CreditReview[]; total: number }>(
    `${base}/credit-reviews?page=${reviewPage}&limit=10`,
    version,
    onExpired,
  );
  const [tracing, setTracing] = useState<CreditReview | null>(null);
  const [transferPage, setTransferPage] = useState(1);
  const traceReview = reviews.data?.data.find((review) => review.id === tracing?.id);
  const transfers = useCreditData<{ data: Transfer[] }>(
    section === 'reviews' && traceReview
      ? `${base}/credit-reviews/${traceReview.id}/transfers?page=${transferPage}&limit=10`
      : null,
    version,
    onExpired,
  );

  function reviewSource(
    entry: { id: string; maximum: number; label: string },
    parentReviewId?: string,
  ) {
    const retry = creditRetryBody();
    openAction({
      title: 'Open credit review',
      submitLabel: 'Hold credits for review',
      description: `${entry.label}. Up to ${creditLabel(entry.maximum)} credits can be disputed. Available credits will be held; already-frozen earnings will be reserved. A coordinator investigates before a different administrator authorizes a correction.`,
      fields: [amountField(entry.maximum), reason],
      submit: (values) =>
        backend(
          `${base}/credit-reviews`,
          'POST',
          retry({
            sourceEntryId: entry.id,
            amount: creditAmount(values.amount!, entry.maximum),
            reason: values.reason!.trim(),
            ...(parentReviewId ? { parentReviewId } : {}),
          }),
        ),
      successMessage: () =>
        'Credit review opened. The server reserved available funds for investigation.',
    });
  }

  function createPool() {
    openAction({
      title: 'Approve community pool',
      description:
        'This pool belongs to the selected organization. Members can donate to it; administrators can use its available credits to fund completed assistance.',
      submitLabel: 'Approve pool',
      fields: [
        { key: 'name', label: 'Pool name', minLength: 1, maxLength: 120 },
        { key: 'description', label: 'Purpose', type: 'textarea', optional: true, maxLength: 500 },
      ],
      submit: (values) =>
        backend(`${base}/donation-pools`, 'POST', {
          name: values.name!.trim(),
          ...(values.description?.trim() ? { description: values.description.trim() } : {}),
        }),
      successMessage: () => 'Community pool approved.',
    });
  }

  function spendPool() {
    if (!selectedPool || !poolHistory.data || !funding.data || funding.data.funding) return;
    const maximum = Math.min(
      Number(poolHistory.data.balance_credits),
      funding.data.verifiedCredits,
      1000,
    );
    const retry = creditRetryBody();
    openAction({
      title: 'Fund completed assistance',
      submitLabel: 'Spend pool credits',
      description: `${selectedPool.name} → ${funding.data.requestNumber}. This retires pool credits without paying the volunteer again. One funding contribution is allowed per request, including a partial contribution. Eligible beneficiaries receive help free regardless of this contribution.`,
      fields: [amountField(maximum), reason],
      submit: (values) =>
        backend(
          `${base}/requests/${requestId}/credit-spending`,
          'POST',
          retry({
            poolId: selectedPool.id,
            amount: creditAmount(values.amount!, maximum),
            reason: values.reason!.trim(),
          }),
        ),
      successMessage: () =>
        'Pool credits spent on the completed assistance. The beneficiary was not charged.',
    });
  }

  function investigate(review: CreditReview) {
    openAction({
      title: 'Record investigation',
      submitLabel: 'Record findings',
      description: `${reviewMemberLabel(review)} · ${creditLabel(review.amount)} disputed credits. Findings are recorded once. A different administrator must approve the final decision.`,
      fields: [
        {
          key: 'investigation',
          label: 'Investigation findings',
          type: 'textarea',
          minLength: 10,
          maxLength: 2000,
        },
      ],
      submit: (values) =>
        backend(`${base}/credit-reviews/${review.id}/investigation`, 'POST', {
          investigation: values.investigation!.trim(),
        }),
      successMessage: () =>
        'Investigation recorded. Independent administrator approval is now required.',
    });
  }

  function resolve(review: CreditReview, decision: 'RELEASE' | 'CORRECT') {
    openAction({
      title: decision === 'CORRECT' ? 'Approve credit correction' : 'Release review hold',
      submitLabel: decision === 'CORRECT' ? 'Approve correction' : 'Release held credits',
      description:
        decision === 'CORRECT'
          ? `Remove ${creditLabel(review.held_amount)} held credits. The original transaction remains in history. This decision is final; any unrecovered amount stays documented without creating a debt.`
          : `Return ${creditLabel(review.held_amount)} held credits to the available balance. Restricted accounts and frozen wallets must first be reinstated.`,
      fields: [
        {
          key: 'resolution',
          label: 'Decision and supporting evidence',
          type: 'textarea',
          minLength: 10,
          maxLength: 2000,
        },
      ],
      submit: (values) =>
        backend(`${base}/credit-reviews/${review.id}/resolution`, 'POST', {
          decision,
          resolution: values.resolution!.trim(),
        }),
      successMessage: () =>
        decision === 'CORRECT'
          ? 'Correction approved and recorded in the ledger.'
          : 'Review hold released.',
    });
  }

  function releaseEarnings() {
    if (!member || !walletHistory.data?.wallet) return;
    const maximum = Math.min(walletHistory.data.wallet.releasableCredits, 1000);
    const retry = creditRetryBody();
    openAction({
      title: 'Release frozen earnings',
      submitLabel: 'Release earnings',
      description: `${memberLabel(member)}. Only this organization’s held earnings are eligible. Credits reserved for a dispute remain held.`,
      fields: [amountField(maximum), reason],
      submit: (values) =>
        backend(
          `${base}/wallets/${member.userId}/release-frozen`,
          'POST',
          retry({ amount: creditAmount(values.amount!, maximum), reason: values.reason!.trim() }),
        ),
      successMessage: () => 'Frozen earnings released to the member’s available balance.',
    });
  }

  function walletStatus(status: 'ACTIVE' | 'FROZEN') {
    if (!member) return;
    const retry = creditRetryBody();
    openAction({
      title: status === 'FROZEN' ? 'Freeze member wallet' : 'Restore member wallet',
      submitLabel: status === 'FROZEN' ? 'Freeze wallet' : 'Restore wallet',
      description: `${memberLabel(member)}. This affects wallet operations across every organization. Balances are preserved. Restoring the wallet does not release frozen earnings or override account restrictions.`,
      fields: [reason],
      submit: (values) =>
        backend(
          `${base}/wallets/${member.userId}/status`,
          'POST',
          retry({ status, reason: values.reason!.trim() }),
        ),
      successMessage: () =>
        status === 'FROZEN'
          ? 'Wallet frozen across the platform.'
          : 'Wallet restored. Frozen funds remain held until separately released.',
    });
  }

  const wallet = walletHistory.data?.wallet;
  const own = member?.userId === userId;
  const activeWallet =
    wallet?.status === 'ACTIVE' && wallet.accountStatus === 'ACTIVE' && !wallet.restricted;
  const totalPoolCredits = localPools.reduce((sum, p) => sum + Number(p.balanceCredits || 0), 0);
  const openReviewsCount =
    reviews.data?.data.filter((r) => !r.decision).length ?? 0;

  return (
    <div className="credit-workspace request-workspace tc-dashboard">
      {/* Row 1: 4 Interactive Summary KPI Cards */}
      <div className="coordinator-kpi-row">
        <button
          type="button"
          className="modern-kpi-card kpi-tone-blue org-kpi-btn"
          style={
            {
              '--kpi-color': '#2f63e6',
              '--kpi-glow': 'rgba(47, 99, 230, 0.10)',
            } as React.CSSProperties
          }
          onClick={() => setSection('pools')}
        >
          <div className="kpi-card-header">
            <span className="kpi-card-label">Community Pools</span>
            <div className="kpi-card-icon" aria-hidden="true">
              <Icon name="organizations" size={18} />
            </div>
          </div>
          <div className="kpi-card-body">
            <strong className="kpi-card-value">{localPools.length.toLocaleString('en-IN')}</strong>
          </div>
          <div className="kpi-card-footer">
            <span className="kpi-card-pill">
              <span className="kpi-pill-dot" aria-hidden="true" />
              Approved assistance funds
            </span>
          </div>
        </button>

        <button
          type="button"
          className="modern-kpi-card kpi-tone-emerald org-kpi-btn"
          style={
            {
              '--kpi-color': '#16a34a',
              '--kpi-glow': 'rgba(22, 163, 74, 0.10)',
            } as React.CSSProperties
          }
          onClick={() => setSection('pools')}
        >
          <div className="kpi-card-header">
            <span className="kpi-card-label">Available Pool Credits</span>
            <div className="kpi-card-icon" aria-hidden="true">
              <Icon name="wallet" size={18} />
            </div>
          </div>
          <div className="kpi-card-body">
            <strong className="kpi-card-value">{creditLabel(totalPoolCredits)}</strong>
          </div>
          <div className="kpi-card-footer">
            <span className="kpi-card-pill">
              <span className="kpi-pill-dot" aria-hidden="true" />
              Voluntary donated hours
            </span>
          </div>
        </button>

        <button
          type="button"
          className="modern-kpi-card kpi-tone-purple org-kpi-btn"
          style={
            {
              '--kpi-color': '#7c3aed',
              '--kpi-glow': 'rgba(124, 58, 237, 0.10)',
            } as React.CSSProperties
          }
          onClick={() => setSection('wallets')}
        >
          <div className="kpi-card-header">
            <span className="kpi-card-label">Member Wallets</span>
            <div className="kpi-card-icon" aria-hidden="true">
              <Icon name="users" size={18} />
            </div>
          </div>
          <div className="kpi-card-body">
            <strong className="kpi-card-value">
              {members.data ? members.data.total.toLocaleString('en-IN') : '—'}
            </strong>
          </div>
          <div className="kpi-card-footer">
            <span className="kpi-card-pill">
              <span className="kpi-pill-dot" aria-hidden="true" />
              Universal time-credit wallets
            </span>
          </div>
        </button>

        <button
          type="button"
          className="modern-kpi-card kpi-tone-amber org-kpi-btn"
          style={
            {
              '--kpi-color': '#d97706',
              '--kpi-glow': 'rgba(217, 119, 6, 0.10)',
            } as React.CSSProperties
          }
          onClick={() => setSection('reviews')}
        >
          <div className="kpi-card-header">
            <span className="kpi-card-label">Credit Reviews</span>
            <div className="kpi-card-icon" aria-hidden="true">
              <Icon name="safety" size={18} />
            </div>
          </div>
          <div className="kpi-card-body">
            <strong className="kpi-card-value">
              {reviews.data ? reviews.data.total.toLocaleString('en-IN') : '—'}
            </strong>
          </div>
          <div className="kpi-card-footer">
            <span className="kpi-card-pill">
              <span className="kpi-pill-dot" aria-hidden="true" />
              {openReviewsCount > 0 ? `${openReviewsCount} awaiting action →` : 'Dual-control ledger holds'}
            </span>
          </div>
        </button>
      </div>

      {/* Policy Callout Banner */}
      <div className="tc-policy-banner">
        <span className="tc-policy-icon" aria-hidden="true">
          <Icon name="safety" size={18} />
        </span>
        <div>
          <strong>Eligible beneficiaries receive assistance free</strong>
          <p>
            Older adults, people with disabilities, and other approved beneficiaries receive help regardless of credit balance. Community pool funding is voluntary.
          </p>
        </div>
      </div>

      {/* Row 2: Segmented Tabs & Action Bar */}
      <div className="sc-action-bar">
        <div className="sc-bar-left">
          <div className="ops-segmented-tabs sc-mode-tabs" role="tablist" aria-label="Time credit section">
            <button
              type="button"
              role="tab"
              className="ops-segmented-tab"
              aria-selected={section === 'pools'}
              aria-pressed={section === 'pools'}
              disabled={pending}
              onClick={() => setSection('pools')}
            >
              Community Pools ({localPools.length})
            </button>
            <button
              type="button"
              role="tab"
              className="ops-segmented-tab"
              aria-selected={section === 'wallets'}
              aria-pressed={section === 'wallets'}
              disabled={pending}
              onClick={() => setSection('wallets')}
            >
              Member Wallets
            </button>
            <button
              type="button"
              role="tab"
              className="ops-segmented-tab"
              aria-selected={section === 'reviews'}
              aria-pressed={section === 'reviews'}
              disabled={pending}
              onClick={() => setSection('reviews')}
            >
              Credit Reviews
              {openReviewsCount > 0 && <span className="sc-tab-badge">{openReviewsCount}</span>}
            </button>
          </div>
        </div>

        <div className="sc-bar-right">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={pending}
            onClick={() => setRefresh((v) => v + 1)}
          >
            <Icon name="refresh" size={15} /> Refresh
          </button>
          {section === 'pools' && permissions.administer && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={pending}
              onClick={createPool}
            >
              <Icon name="plus" size={16} /> Approve pool
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: COMMUNITY POOLS */}
      {section === 'pools' && (
        <div className="tc-stack">
          <Feedback error={pools.error} loading={pools.loading} />

          {pools.data && localPools.length > 0 && (
            <div className="tc-pools-grid">
              {localPools.map((pool) => {
                const isSelected = pool.id === poolId;
                return (
                  <button
                    key={pool.id}
                    type="button"
                    className={`na-card tc-pool-card${isSelected ? ' is-selected' : ''}`}
                    disabled={pending}
                    aria-pressed={isSelected}
                    onClick={() => {
                      setPoolId(pool.id);
                      setPoolPage(1);
                      setRequestId('');
                      setRequestPage(1);
                    }}
                  >
                    <div className="tc-pool-top">
                      <span className="cu-head-icon is-blue" aria-hidden="true">
                        <Icon name="wallet" size={18} />
                      </span>
                      <span className={`sc-status-pill ${isSelected ? 'is-active' : 'is-draft'}`}>
                        <i aria-hidden="true" /> {isSelected ? 'Inspecting' : 'Select pool'}
                      </span>
                    </div>
                    <strong className="tc-pool-name">{pool.name}</strong>
                    <div className="tc-pool-balance">
                      <span>{creditLabel(pool.balanceCredits)}</span>
                      <small>available credits</small>
                    </div>
                    <span className="tc-pool-cta">
                      View ledger &amp; fund requests <Icon name="arrowRight" size={13} />
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {pools.data && !localPools.length && (
            <div className="na-card na-all-clear">
              <span className="na-clear-badge" aria-hidden="true">
                <Icon name="wallet" size={22} />
              </span>
              <strong>No community pools in this municipality yet</strong>
              <p>
                Approve a community pool so members can donate time credits to support local assistance visits.
              </p>
              {permissions.administer && (
                <div className="na-clear-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={pending}
                    onClick={createPool}
                  >
                    <Icon name="plus" size={15} /> Approve first pool
                  </button>
                </div>
              )}
            </div>
          )}

          <Feedback error={poolHistory.error} loading={poolHistory.loading} />

          {selectedPool && poolHistory.data && (
            <section className="na-card cu-section-card" aria-label="Pool history">
              <header className="cu-card-head">
                <div className="cu-head-left">
                  <span className="cu-head-icon is-emerald" aria-hidden="true">
                    <Icon name="wallet" size={18} />
                  </span>
                  <div>
                    <h3>{selectedPool.name}</h3>
                    <p>Pool ledger transactions and voluntary request funding</p>
                  </div>
                </div>
                <div className="cu-head-right">
                  <span className="sc-spec-chip is-open">
                    {creditLabel(poolHistory.data.balance_credits)} available
                  </span>
                  <span className="sc-spec-chip">
                    {creditLabel(poolHistory.data.frozen_credits)} frozen
                  </span>
                </div>
              </header>

              <div className="cu-card-body">
                <Ledger
                  data={poolHistory.data.data}
                  pending={pending}
                  openReview={(entry) =>
                    reviewSource({
                      id: entry.id,
                      maximum: Number(entry.reviewable_amount),
                      label: selectedPool.name,
                    })
                  }
                />
                <Pages
                  page={poolPage}
                  total={poolHistory.data.total}
                  setPage={setPoolPage}
                  pending={pending}
                />

                {permissions.administer && (
                  <section className="tc-funding-box" aria-label="Fund completed assistance">
                    <div>
                      <h4>Fund Completed Assistance</h4>
                      <p>
                        Retire donated pool credits against a completed request (cannot exceed verified credits or pool balance).
                      </p>
                    </div>
                    <Feedback
                      error={completed.error || funding.error}
                      loading={completed.loading || funding.loading}
                    />
                    {completed.data && (
                      <>
                        <label className="cu-field-stack">
                          <span>Select completed request</span>
                          <select
                            className="form-input"
                            value={requestId}
                            disabled={pending}
                            onChange={(event) => setRequestId(event.target.value)}
                          >
                            <option value="">Choose a completed request…</option>
                            {completed.data.data.map((row) => (
                              <option key={row.id} value={row.id}>
                                {row.requestNumber} ·{' '}
                                {row.serviceCatalog?.customLabelEn ||
                                  row.serviceCatalog?.globalService?.nameEn ||
                                  'Assistance'}
                              </option>
                            ))}
                          </select>
                        </label>
                        {!completed.data.data.length && (
                          <p className="help-text">
                            No completed requests yet. Beneficiary assistance remains free.
                          </p>
                        )}
                        {completed.data.total > 10 && (
                          <Pages
                            page={requestPage}
                            total={completed.data.total}
                            pending={pending}
                            setPage={(page) => {
                              setRequestPage(page);
                              setRequestId('');
                            }}
                          />
                        )}
                      </>
                    )}
                    {funding.data && (
                      <div className="tc-funding-summary">
                        <span>
                          Verified service credits: <strong>{creditLabel(funding.data.verifiedCredits)}</strong>
                        </span>
                        {funding.data.funding ? (
                          <span className="sc-status-pill is-active" role="status">
                            <i aria-hidden="true" /> Already funded ({creditLabel(funding.data.funding.amount)} ·{' '}
                            {funding.data.funding.source})
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={
                              pending ||
                              Number(poolHistory.data.balance_credits) < 0.01 ||
                              funding.data.verifiedCredits < 0.01 ||
                              funding.data.status !== 'COMPLETED'
                            }
                            onClick={spendPool}
                          >
                            Fund from this pool
                          </button>
                        )}
                      </div>
                    )}
                  </section>
                )}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 2: MEMBER WALLETS */}
      {section === 'wallets' && (
        <div className="tc-stack">
          <div className="na-card sc-filter-card">
            <div className="sc-filter-controls">
              <div className="sc-search-box">
                <Icon name="search" size={16} />
                <input
                  type="search"
                  aria-label="Search member wallets"
                  placeholder="Search approved member by name, membership number, or phone…"
                  value={search}
                  disabled={pending}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setMemberPage(1);
                  }}
                />
                {search && (
                  <button
                    type="button"
                    className="sc-clear-icon"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearch('');
                      setMemberPage(1);
                    }}
                  >
                    <Icon name="close" size={14} />
                  </button>
                )}
              </div>

              {members.data && (
                <span className="sc-match-count">
                  <strong>{members.data.total.toLocaleString('en-IN')}</strong> approved members
                </span>
              )}
            </div>
          </div>

          <Feedback error={members.error} loading={members.loading} />

          {members.data && (
            <div className="table-container glass-panel modern-table-container">
              <table className="custom-table mbr-table">
                <thead>
                  <tr>
                    <th style={{ width: '44%' }}>Member</th>
                    <th style={{ width: '24%' }}>Membership Code</th>
                    <th style={{ width: '20%' }}>Phone</th>
                    <th style={{ width: '12%', textAlign: 'right' }}>Wallet</th>
                  </tr>
                </thead>
                <tbody>
                  {members.data.memberships.map((row) => (
                    <tr
                      key={row.id}
                      className="mbr-row"
                      onClick={() => {
                        setMember(row);
                        setWalletPage(1);
                      }}
                    >
                      <td>
                        <div className="mbr-identity">
                          <div className="mbr-avatar is-approved" aria-hidden="true">
                            {memberLabel(row)[0]?.toUpperCase()}
                          </div>
                          <strong>{memberLabel(row)}</strong>
                        </div>
                      </td>
                      <td>
                        {row.membershipNumber ? (
                          <code className="sc-code-tag">{row.membershipNumber}</code>
                        ) : (
                          <span className="mbr-unassigned">—</span>
                        )}
                      </td>
                      <td>
                        <span className="mbr-phone mono">{row.user?.phoneE164 ?? '—'}</span>
                      </td>
                      <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={pending}
                          onClick={() => {
                            setMember(row);
                            setWalletPage(1);
                          }}
                        >
                          <Icon name="wallet" size={14} /> Open wallet
                        </button>
                      </td>
                    </tr>
                  ))}

                  {!members.data.memberships.length && (
                    <tr>
                      <td colSpan={4} className="sc-proposals-empty-cell">
                        <div className="sc-proposals-empty">
                          <span className="sc-empty-icon" aria-hidden="true">
                            <Icon name="users" size={22} />
                          </span>
                          <strong>No matching approved members</strong>
                          <p>Try searching by another name, membership number, or phone number.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {members.data && members.data.total > 10 && (
            <Pages
              page={memberPage}
              total={members.data.total}
              setPage={setMemberPage}
              pending={pending}
            />
          )}

          {member &&
            createPortal(
              <div
                className="modal-backdrop wallet-modal-backdrop"
                data-admin-theme={theme}
                onMouseDown={(event) => {
                  if (event.target === event.currentTarget) setMember(null);
                }}
              >
                <section
                  className="modal-content wallet-modal-content"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="wallet-dialog-title"
                >
                  <div className="wallet-modal-heading">
                    <div>
                      <span className="wallet-modal-kicker">UNIVERSAL TIME-CREDIT WALLET</span>
                      <h2 id="wallet-dialog-title">{memberLabel(member)}’s Wallet</h2>
                      <p>Universal balance, hold status, and organization credit ledger.</p>
                    </div>
                    <button
                      ref={closeWalletDialog}
                      type="button"
                      className="icon-button wallet-dialog-close"
                      aria-label="Close member wallet"
                      onClick={() => setMember(null)}
                    >
                      <Icon name="close" size={17} />
                    </button>
                  </div>
                  {walletHistory.error && (
                    <p className="error-message" role="alert">
                      {walletHistory.error}
                    </p>
                  )}
                  {walletHistory.loading && (
                    <p className="loading-line" role="status">
                      Loading wallet history…
                    </p>
                  )}
                  {walletHistory.data && (
                    <>
                      {!wallet && (
                        <p className="empty-state">
                          No time-credit wallet has been created for this member yet.
                        </p>
                      )}
                      {wallet && (
                        <>
                          <div className="tc-wallet-tiles">
                            <div className="tc-wallet-tile">
                              <span>Available balance</span>
                              <strong>{creditLabel(wallet.balanceCredits)}</strong>
                              <small>Spendable / transferable</small>
                            </div>
                            <div className="tc-wallet-tile">
                              <span>Frozen credits</span>
                              <strong>{creditLabel(wallet.frozenCredits)}</strong>
                              <small>Held or cooling off</small>
                            </div>
                            <div className="tc-wallet-tile">
                              <span>Wallet status</span>
                              <strong>
                                {wallet.status === 'ACTIVE' ? 'Active' : 'Frozen / Closed'}
                              </strong>
                              <small>
                                Account {wallet.accountStatus.replaceAll('_', ' ').toLowerCase()}
                                {wallet.restricted ? ' · Restricted' : ''}
                              </small>
                            </div>
                          </div>

                          <div className="wallet-dialog-actions">
                            {permissions.administer && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                disabled={
                                  pending || own || !activeWallet || wallet.releasableCredits < 0.01
                                }
                                onClick={releaseEarnings}
                              >
                                Release frozen earnings ({creditLabel(wallet.releasableCredits)})
                              </button>
                            )}
                            {permissions.controlWallet &&
                              ['ACTIVE', 'FROZEN'].includes(wallet.status) && (
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm sc-deactivate-btn"
                                  disabled={
                                    pending ||
                                    own ||
                                    (wallet.status === 'FROZEN' &&
                                      (wallet.accountStatus !== 'ACTIVE' || wallet.restricted))
                                  }
                                  onClick={() =>
                                    walletStatus(wallet.status === 'FROZEN' ? 'ACTIVE' : 'FROZEN')
                                  }
                                >
                                  {wallet.status === 'FROZEN' ? 'Restore wallet' : 'Freeze wallet'}
                                </button>
                              )}
                          </div>
                          {own && (
                            <p className="help-text">
                              Another staff member must review or release your own credits.
                            </p>
                          )}
                          <Ledger
                            data={walletHistory.data.data}
                            pending={pending}
                            own={own}
                            openReview={(entry) =>
                              reviewSource({
                                id: entry.id,
                                maximum: Number(entry.reviewable_amount),
                                label: `${memberLabel(member)} · ${kind(entry.tx_type)}`,
                              })
                            }
                          />
                          {walletHistory.data.total > 10 && (
                            <Pages
                              page={walletPage}
                              total={walletHistory.data.total}
                              setPage={setWalletPage}
                              pending={pending}
                            />
                          )}
                        </>
                      )}
                    </>
                  )}
                </section>
              </div>,
              document.body,
            )}
        </div>
      )}

      {/* TAB 3: CREDIT REVIEWS */}
      {section === 'reviews' && (
        <div className="tc-stack">
          <Feedback error={reviews.error} loading={reviews.loading} />
          {reviews.data && (
            <>
              {reviews.data.data.length === 0 ? (
                <div className="na-card na-all-clear">
                  <span className="na-clear-badge" aria-hidden="true">
                    <Icon name="check" size={22} />
                  </span>
                  <strong>No credit reviews in this municipality</strong>
                  <p>
                    Start a dual-control investigation from any member wallet transaction or community pool ledger entry when needed.
                  </p>
                </div>
              ) : (
                <div className="cu-feed-list">
                  {reviews.data.data.map((review) => {
                    const statusTone =
                      review.decision === 'CORRECT' || review.decision === 'RELEASE'
                        ? 'is-active'
                        : 'is-paused';
                    const statusLabel =
                      review.decision === 'CORRECT'
                        ? 'Corrected'
                        : review.decision === 'RELEASE'
                          ? 'Released'
                          : review.investigated_by
                            ? 'Awaiting admin decision'
                            : 'Awaiting investigation';

                    return (
                      <section
                        key={review.id}
                        className="na-card cu-section-card"
                        aria-label={`Credit review for ${reviewMemberLabel(review)}`}
                      >
                        <header className="cu-card-head">
                          <div className="cu-head-left">
                            <span className="cu-head-icon is-amber" aria-hidden="true">
                              <Icon name="safety" size={18} />
                            </span>
                            <div>
                              <h3>{reviewMemberLabel(review)}</h3>
                              <p>
                                {creditLabel(review.amount)} disputed ·{' '}
                                {creditLabel(review.held_amount)} held ·{' '}
                                {indiaTime(review.created_at)}
                              </p>
                            </div>
                          </div>
                          <span className={`sc-status-pill ${statusTone}`}>
                            <i aria-hidden="true" /> {statusLabel}
                          </span>
                        </header>

                        <div className="cu-card-body">
                          {review.request_number && (
                            <span className="sc-code-tag">{review.request_number}</span>
                          )}
                          <div className="sc-local-callout">
                            <strong>Reason:</strong> {review.reason}
                          </div>
                          {review.investigation && (
                            <div className="sc-local-callout">
                              <strong>Investigation:</strong> {review.investigation}
                            </div>
                          )}
                          {review.resolution && (
                            <div className="sc-local-callout">
                              <strong>Decision:</strong> {review.resolution}
                            </div>
                          )}
                          {review.parent_review_id && (
                            <p className="help-text">
                              Linked to an earlier review through a donation.
                            </p>
                          )}
                          {!review.decision && review.pending_children > 0 && (
                            <p className="help-text">
                              Resolve {review.pending_children} linked review(s) before this one.
                            </p>
                          )}
                          {!review.decision &&
                            (review.opened_by === userId ||
                              review.investigated_by === userId) && (
                              <p className="help-text">
                                Dual-control rule: A different administrator must authorize this decision.
                              </p>
                            )}
                          <div className="cu-action-row">
                            {!review.decision &&
                              !review.investigated_by &&
                              permissions.investigate &&
                              review.subject_user_id !== userId && (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  disabled={pending}
                                  onClick={() => investigate(review)}
                                >
                                  Record investigation
                                </button>
                              )}
                            {canResolveReview(review, userId, permissions.administer) && (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  disabled={pending}
                                  onClick={() => resolve(review, 'RELEASE')}
                                >
                                  Release hold
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  disabled={pending}
                                  onClick={() => resolve(review, 'CORRECT')}
                                >
                                  Approve correction
                                </button>
                              </>
                            )}
                            {review.wallet_id && (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                disabled={pending}
                                onClick={() => {
                                  setTracing(review);
                                  setTransferPage(1);
                                }}
                              >
                                Trace donations
                              </button>
                            )}
                          </div>
                        </div>
                      </section>
                    );
                  })}
                </div>
              )}

              {reviews.data.total > 10 && (
                <Pages
                  page={reviewPage}
                  total={reviews.data.total}
                  setPage={(page) => {
                    setReviewPage(page);
                    setTracing(null);
                  }}
                  pending={pending}
                />
              )}
            </>
          )}

          {traceReview && (
            <section className="na-card cu-section-card" aria-label="Linked donations">
              <header className="cu-card-head">
                <div className="cu-head-left">
                  <span className="cu-head-icon is-blue" aria-hidden="true">
                    <Icon name="arrowRight" size={18} />
                  </span>
                  <div>
                    <h3>Linked Donations</h3>
                    <p>Outbound transfers from this wallet for investigation</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setTracing(null)}
                >
                  Close
                </button>
              </header>
              <div className="cu-card-body">
                <Feedback error={transfers.error} loading={transfers.loading} />
                {transfers.data?.data.map((transfer) => (
                  <div className="document-row mbr-doc-row" key={transfer.source_entry_id}>
                    <div>
                      <strong>{transfer.recipient_label}</strong>
                      <div className="help-text">
                        {creditLabel(transfer.amount)} credits · {transfer.organization_name} ·{' '}
                        {indiaTime(transfer.created_at)}
                      </div>
                    </div>
                    {!traceReview.decision &&
                      transfer.review_organization_id === organizationId &&
                      Number(traceReview.unallocated_amount) > 0 && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={pending}
                          onClick={() =>
                            reviewSource(
                              {
                                id: transfer.source_entry_id,
                                maximum: Math.min(
                                  Number(transfer.amount),
                                  Number(traceReview.unallocated_amount),
                                ),
                                label: transfer.recipient_label,
                              },
                              traceReview.id,
                            )
                          }
                        >
                          Review transfer
                        </button>
                      )}
                    {transfer.review_organization_id !== organizationId && (
                      <span className="help-text">
                        Requires review by {transfer.organization_name} staff.
                      </span>
                    )}
                  </div>
                ))}
                {transfers.data && !transfers.data.data.length && (
                  <p className="help-text">No linked donations on this page.</p>
                )}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
