'use client';
import { InstantHelpReviews } from '@/components/instant-help-reviews';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { createPortal } from 'react-dom';
import type { Action } from '@/lib/admin-types';
import { CommunityAnnouncements } from '@/components/community-announcements';
import { NeedsAttention, type AttentionDestination } from '@/components/needs-attention';
import { SafetyAlerts, useOpenSafetyAlerts } from '@/components/safety-alerts';
import { Complaints, useOpenComplaints } from '@/components/complaints';
import { RestrictionCases, useWaitingRestrictions } from '@/components/restriction-cases';
import { Closures, useWaitingClosures } from '@/components/closures';
import type { ActivityPoint } from '@/components/dashboard-charts';
import { Loyalty } from '@/components/loyalty';
import { phoneChangeAction, PhoneRecoveries, useWaitingRecoveries } from '@/components/phone-recoveries';
import { usePendingSkillReviews } from '@/components/service-operations';
import { MemberSkillsDrawerPanel } from '@/components/member-skills-drawer-panel';
import { ApiManagement } from '@/components/api-management';
import {
  NOC_STATUS,
  WardNocSection,
  WardsPanel,
  wardLabel,
  type Noc,
  type Ward,
} from '@/components/wards';
import { WardsZonesExplorer } from '@/components/wards-zones-explorer';
import { AdminLoading, AdminSessionLoading } from '@/components/admin-loading';
import { AdminLoginAlert, AdminLoginButton, AdminSignInLayout } from '@/components/admin-sign-in-layout';
import { AdminPageSearch, AdminProfileDropdown, AdminThemeButton, useAdminTheme } from '@/components/admin-toolbar';
import { BrandMark, Icon, type IconName } from '@/components/icons';
import { api, ApiError, backend } from '@/lib/api';
import { firebaseMessage, sendPhoneCode, type FirebaseWebConfig } from '@/lib/firebase-phone';
import {
  SUBTAB_LABELS,
  WORKSPACES,
  WORKSPACE_GROUPS,
  workspaceForTab,
  type AdminTabId,
  type WorkspaceId,
} from '@/lib/admin-workspaces';

const Reports = dynamic(() => import('@/components/reports').then((module) => module.Reports), {
  loading: () => <AdminLoading>Loading section…</AdminLoading>,
});
const ActivityTrend = dynamic(() => import('@/components/dashboard-charts').then((module) => module.ActivityTrend), {
  loading: () => <AdminLoading>Loading section.</AdminLoading>,
});
const CoordinatorRequests = dynamic(() => import('@/components/coordinator-requests').then((module) => module.CoordinatorRequests), {
  loading: () => <AdminLoading>Loading section…</AdminLoading>,
});
const ServiceCatalogue = dynamic(() => import('@/components/service-catalogue').then((module) => module.ServiceCatalogue), {
  loading: () => <AdminLoading>Loading section…</AdminLoading>,
});
const ServiceOperations = dynamic(() => import('@/components/service-operations').then((module) => module.ServiceOperations), {
  loading: () => <AdminLoading>Loading section…</AdminLoading>,
});
const TimeCredits = dynamic(() => import('@/components/time-credits').then((module) => module.TimeCredits), {
  loading: () => <AdminLoading>Loading section…</AdminLoading>,
});

type Tab = AdminTabId;
type Grant = { id: string; role: string; status: string };
type Membership = {
  id: string;
  userId: string;
  organizationId: string;
  status: string;
  membershipNumber?: string | null;
  user?: {
    phoneE164: string;
    fullName?: string | null;
    profilePhotoId?: string | null;
    verifiedIdentity?: {
      verificationStatus: string;
      verifiedAt?: string | null;
      rejectionReason?: string | null;
      documentType?: string | null;
      documentLast4?: string | null;
      verificationNotes?: string | null;
    } | null;
  };
  roleGrants: Grant[];
  rejectionReason?: string | null;
  requestedRole?: string | null;
  /** The member's ward and current ward NOC (detail), or the NOC's status (list). */
  ward?: Ward | null;
  noc?: Noc | null;
  nocStatus?: Noc['status'] | null;
  applicationNotes?: string | null;
  applicationDetails?: {
    participationIntent?: 'VOLUNTEER' | 'HELP' | 'BOTH';
    helpFor?: 'BENEFICIARY' | 'CAREGIVER';
    volunteer?: {
      maxTravelRadiusKm: number;
      availableAtShortNotice: boolean;
      usualDays: string[];
      usualTimes: string[];
      skillCodes: string[];
    };
  };
};
/** "+919876543210" reads as "+91 98765 43210"; other numbers are left as stored. */
const phone = (value?: string) =>
  value && /^\+91\d{10}$/.test(value) ? `+91 ${value.slice(3, 8)} ${value.slice(8)}` : value;
const listed = (values: string[] = []) =>
  values.length ? values.map((value) => label(value)).join(', ') : 'Not given';

function MemberAvatar({
  organizationId,
  membershipId,
  photoVersion,
  name,
  tone,
  size = 'row',
}: {
  organizationId: string;
  membershipId: string;
  photoVersion?: string | null | undefined;
  name: string;
  tone: 'approved' | 'pending' | 'muted';
  size?: 'row' | 'modal';
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [membershipId, photoVersion]);
  const initial = (name.trim()[0] ?? 'M').toUpperCase();
  const baseClass =
    size === 'modal'
      ? 'pw-modal-avatar ob-avatar-shell'
      : `ob-avatar ob-avatar-shell is-${tone}`;

  if (photoVersion && !failed && organizationId !== 'GLOBAL') {
    return (
      <span className={baseClass}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/api/backend/organizations/${organizationId}/memberships/${membershipId}/photo?v=${encodeURIComponent(photoVersion)}`}
          alt={name}
          className="ob-avatar-img"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      </span>
    );
  }

  return (
    <span className={baseClass} aria-hidden="true">
      {initial}
    </span>
  );
}
type Profile = {
  id: string;
  phoneE164: string;
  status: string;
  memberships: { organizationId: string; status: string; roles: string[] }[];
  /** Whether this sign-in still needs the emailed staff code. */
  staffCheck?: {
    required: boolean;
    verified: boolean;
    hasEmail: boolean;
    maskedEmail: string | null;
  };
};
const needsStaffCode = (profile: Profile) =>
  Boolean(profile.staffCheck?.required && !profile.staffCheck.verified);
type Organization = {
  id: string;
  code: string;
  name: string;
  district: string;
  type: string;
  status: string;
  branding?: { appDisplayName: string; primaryColor: string; secondaryColor: string };
};
type Audit = {
  id: string;
  eventType: string;
  actorId?: string;
  organizationId?: string;
  createdAt: string;
  payload: Record<string, unknown>;
};
function activityIcon(eventType: string): IconName {
  if (/^(TIME_CREDIT|CREDIT|WALLET)/.test(eventType)) return 'wallet';
  if (/^SERVICE_REQUEST/.test(eventType)) return 'requests';
  if (/^(ORG_CATALOGUE|GLOBAL_SERVICE|SERVICE_CATALOGUE)/.test(eventType)) return 'catalogue';
  if (/^(ORG|ORGANIZATION)_/.test(eventType)) return 'organizations';
  if (/^MEMBERSHIP/.test(eventType)) return 'memberships';
  return 'audit';
}

type AdminNotification = {
  id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, string>;
  createdAt: string;
  sentAt: string | null;
};
type Document = { id: string; documentType: string; storageKey: string; reviewStatus: string };
type Metrics = {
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
type View = {
  memberships: Membership[];
  events: Audit[];
  metrics: Metrics | null;
  total: number;
};
const empty = (): View => ({
  memberships: [],
  events: [],
  metrics: null,
  total: 0,
});
const PAGES: {
  id: Tab;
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
}[] = [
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
  { id: 'instant-help', text: 'Instant help', icon: 'lightning', group: 'Service delivery', description: 'Verify unplanned help and approve time credits' },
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
    coordinatorDescription: 'Recommend a restriction for Municipality Admin review; recommendations do not take effect until approved',
  },
  {
    id: 'closures',
    text: 'Account Closures',
    icon: 'closures',
    group: 'Safety & governance',
    description: 'Report deaths or duplicate accounts and recommend what happens to remaining credits',
    coordinatorText: 'Closure Reports',
    coordinatorDescription: 'Report a death or duplicate account and recommend a credit transfer for admin review',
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
    coordinatorDescription: 'Review lost-phone or SIM recovery cases; higher-risk changes need Super Admin approval',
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
const OPERATIONS = ['VOLUNTEER', 'BENEFICIARY', 'CAREGIVER', 'MERCHANT'];
const STAFF = ['COORDINATOR', 'MUNICIPALITY_ADMIN', 'SUPER_ADMIN'];
const approved = (profile: Profile) =>
  profile.memberships.filter((member) => member.status === 'APPROVED');
const globalAdmin = (profile: Profile) =>
  approved(profile).some((member) => member.roles.includes('SUPER_ADMIN'));
const staffMemberships = (profile: Profile) =>
  approved(profile).filter((member) =>
    member.roles.some((role) => STAFF.includes(role) || role === 'MERCHANT'),
  );
const coordinatorMembership = (profile: Profile) =>
  approved(profile).find((member) => member.roles.includes('COORDINATOR'));
/** Words whose capitals a plain "Sentence case" would lose. */
const LABELS: Record<string, string> = {
  ID_VERIFIED: 'ID verified',
  VOTER_ID: 'Voter ID',
  PAN_CARD: 'PAN card',
  DRIVING_LICENSE: 'Driving licence',
};
const label = (value: string) =>
  LABELS[value] ??
  value
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/^./, (char) => char.toUpperCase());
function Badge({ value }: { value: string }) {
  const tone = ['ACTIVE', 'APPROVED', 'RESOLVED', 'VERIFIED', 'ID_VERIFIED'].includes(value)
    ? 'active'
    : ['SUSPENDED', 'REJECTED', 'ARCHIVED'].includes(value)
      ? 'suspended'
      : 'pending';
  return <span className={`badge badge-${tone}`}>{label(value)}</span>;
}
function OrganizationScopeSelect({
  organizations,
  value,
  includeGlobal,
  disabled,
  onChange,
}: {
  organizations: Organization[];
  value: string;
  includeGlobal: boolean;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const typeahead = useRef({ text: '', time: 0 });
  const items = [
    ...(includeGlobal
      ? [{ id: 'GLOBAL', name: 'All organizations', district: 'Platform-wide scope', type: '' }]
      : []),
    ...organizations,
  ];
  const selectedIndex = Math.max(
    0,
    items.findIndex((item) => item.id === value),
  );
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(selectedIndex);
  const selected = items[selectedIndex];

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', closeOutside);
    return () => document.removeEventListener('mousedown', closeOutside);
  }, [open]);

  useEffect(() => {
    if (open) document.getElementById(`tenant-option-${activeIndex}`)?.scrollIntoView({ block: 'nearest' });
    else typeahead.current = { text: '', time: 0 };
  }, [open, activeIndex]);

  function choose(index: number) {
    const item = items[index];
    if (!item) return;
    onChange(item.id);
    setActiveIndex(index);
    setOpen(false);
    trigger.current?.focus();
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        setActiveIndex(selectedIndex);
        setOpen(true);
      } else {
        setActiveIndex(
          (index) => (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length,
        );
      }
    } else if (event.key === 'Home' && open) {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === 'End' && open) {
      event.preventDefault();
      setActiveIndex(items.length - 1);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!open) {
        setActiveIndex(selectedIndex);
        setOpen(true);
      } else choose(activeIndex);
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(false);
    } else if (event.key === 'Tab') {
      setOpen(false);
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const now = Date.now();
      const text = (now - typeahead.current.time < 700 ? typeahead.current.text : '') + event.key.toLowerCase();
      typeahead.current = { text, time: now };
      const match = items.findIndex((item) => item.name.toLowerCase().startsWith(text));
      if (match < 0) return;
      event.preventDefault();
      setActiveIndex(match);
      setOpen(true);
    }
  }

  return (
    <div className={`scope-select ${open ? 'is-open' : ''}`} ref={root}>
      <button
        id="tenant-select"
        ref={trigger}
        type="button"
        role="combobox"
        className="scope-select-trigger"
        aria-labelledby="organization-scope-label"
        aria-describedby={includeGlobal ? 'tenant-scope-value' : undefined}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="tenant-options"
        aria-activedescendant={open ? `tenant-option-${activeIndex}` : undefined}
        disabled={disabled || items.length === 0}
        onClick={() => {
          setActiveIndex(selectedIndex);
          setOpen((current) => !current);
        }}
        onKeyDown={handleKeyDown}
      >
        <span className="scope-current-icon">
          <Icon name={selected?.id === 'GLOBAL' ? 'globe' : 'organizations'} />
        </span>
        <span className="scope-current-text">
          {includeGlobal && <span className="scope-current-caption">Municipality scope</span>}
          <strong id={includeGlobal ? 'tenant-scope-value' : undefined}>{selected?.name ?? 'Choose an organization'}</strong>
          <small>
            {selected?.id === 'GLOBAL'
              ? 'Platform-wide scope'
              : selected
                ? `${selected.district} · ${label(selected.type)}`
                : 'No organizations available'}
          </small>
        </span>
        <span className="scope-chevron">
          <Icon name="chevronDown" />
        </span>
      </button>
      {open && (
        <div
          className="scope-options"
          id="tenant-options"
          role="listbox"
          aria-label="Choose organization"
        >
          <div className="scope-options-label">{includeGlobal ? 'Switch municipality' : 'Available organizations'}</div>
          {items.map((item, index) => (
            <button
              key={item.id}
              id={`tenant-option-${index}`}
              type="button"
              role="option"
              tabIndex={-1}
              aria-selected={item.id === value}
              className={`scope-option ${item.id === value ? 'selected' : ''} ${index === activeIndex ? 'active' : ''}`}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => choose(index)}
            >
              <span className="scope-option-mark">
                <Icon name={item.id === 'GLOBAL' ? 'globe' : 'organizations'} />
              </span>
              <span className="scope-option-text">
                <strong>{item.name}</strong>
                <small>
                  {item.id === 'GLOBAL'
                    ? 'View platform-wide records'
                    : `${item.district} · ${label(item.type)}`}
                </small>
              </span>
              {item.id === value && (
                <span className="scope-option-check">
                  <Icon name="check" />
                </span>
              )}
            </button>
          ))}
          {items.length === 0 && <p className="scope-options-empty">No organizations available.</p>}
        </div>
      )}
    </div>
  );
}
function VerificationCode({
  value, onChange, busy, invalid, label,
}: {
  value: string;
  onChange: (value: string) => void;
  busy: boolean;
  invalid: boolean;
  label: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.focus(); }, []);

  return (
    <label className="admin-otp-field">
      {label}
      <input
        ref={input}
        className="form-input admin-otp-input"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="000000"
        required
        pattern="[0-9]{6}"
        maxLength={6}
        readOnly={busy}
        aria-invalid={invalid || undefined}
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
        onPaste={(event) => {
          if (busy) return;
          const digits = event.clipboardData.getData('text').replace(/[^0-9]/g, '');
          if (digits.length === 6) {
            event.preventDefault();
            onChange(digits);
          }
        }}
      />
    </label>
  );
}

function SignIn({ onSignedIn }: { onSignedIn: (profile: Profile) => void }) {
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [action, setAction] = useState<'send' | 'verify' | null>(null);
  const [development, setDevelopment] = useState(false);
  const [configFailed, setConfigFailed] = useState(false);
  const [configRevision, setConfigRevision] = useState(0);
  // undefined while loading; null uses the server's configured OTP flow.
  const [firebase, setFirebase] = useState<FirebaseWebConfig | null>();
  const confirmCode = useRef<((code: string) => Promise<string>) | null>(null);
  const recaptcha = useRef<HTMLDivElement>(null);
  const phoneInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    api<Partial<FirebaseWebConfig>>('/api/firebase-config', 'GET', undefined, controller.signal)
      .then((config) => {
        if (!controller.signal.aborted) setFirebase(config.apiKey ? config as FirebaseWebConfig : null);
      })
      .catch(() => {
        if (!controller.signal.aborted) setConfigFailed(true);
      });
    return () => controller.abort();
  }, [configRevision]);

  const busy = action !== null;
  const normalized = phone.startsWith('+') ? phone : `+91${phone}`;
  function resetNumber() {
    setSent(false);
    setCode('');
    setDevelopment(false);
    setError('');
    confirmCode.current = null;
    requestAnimationFrame(() => phoneInput.current?.focus());
  }

  async function send() {
    if (busy || firebase === undefined) return;
    setAction('send');
    setError('');
    try {
      if (firebase) {
        confirmCode.current = await sendPhoneCode(firebase, normalized, recaptcha.current!);
        setCode('');
      } else {
        const result = await api<{ devOtp?: string }>('/api/session', 'POST', {
          action: 'request-code', phone: normalized,
        });
        setCode(result.devOtp ?? '');
        setDevelopment(Boolean(result.devOtp));
      }
      setSent(true);
    } catch (cause) {
      setError(firebaseMessage(cause) ?? (cause instanceof Error ? cause.message : 'Could not send a code. Try again.'));
    } finally {
      setAction(null);
    }
  }

  async function verify() {
    if (busy || !/^[0-9]{6}$/.test(code)) return;
    setAction('verify');
    setError('');
    try {
      const payload = firebase
        ? { action: 'firebase', idToken: await confirmCode.current!(code) }
        : { action: 'verify', phone: normalized, code };
      onSignedIn(await api<Profile>('/api/session', 'POST', payload));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 403 && cause.message === 'This dashboard requires staff or merchant access') {
        resetNumber();
        setError('This number has no approved staff or merchant access. Use the number linked to your admin account or ask your administrator to check your role.');
      } else {
        setError(firebaseMessage(cause) ?? (cause instanceof Error ? cause.message : 'Could not verify the code. Try again.'));
      }
    } finally {
      setAction(null);
    }
  }

  return (
    <div key={sent ? 'phone-code' : 'phone-number'} className="admin-login-step">
      {sent && <p className="admin-login-step-label">Phone verification</p>}
      <h1 id="admin-login-title">{sent ? 'Enter your code' : 'Welcome back'}</h1>
      <p>{sent
        ? (development ? 'Enter the 6-digit test code.' : `Enter the 6-digit code sent to ${normalized}.`)
        : 'Sign in to your admin workspace with your mobile number.'}</p>
      <form className="stack" onSubmit={(event) => {
        event.preventDefault();
        void (sent ? verify() : send());
      }}>
        {!sent && (
          <label>
            Mobile number
            <span className="admin-login-field">
              <Icon name="phoneRecovery" size={17} />
              <input ref={phoneInput} className="form-input" autoComplete="tel" type="tel"
                placeholder="10-digit mobile number" required pattern="(\+[1-9][0-9]{7,14}|[6-9][0-9]{9})"
                value={phone} readOnly={busy} onChange={(event) => {
                  setPhone(event.target.value.replace(/[^+0-9]/g, '').slice(0, 16));
                  setError('');
                }} />
            </span>
          </label>
        )}
        {sent && (
          <VerificationCode label="Verification code" value={code} busy={busy} invalid={Boolean(error)}
            onChange={(value) => { setCode(value); setError(''); }} />
        )}
        {development && <p className="admin-login-notice">Test code supplied by the local server.</p>}
        {error && <AdminLoginAlert>{error}</AdminLoginAlert>}
        {configFailed && <AdminLoginAlert>Sign-in is temporarily unavailable. Try again to reconnect.</AdminLoginAlert>}
        <div className="admin-login-recaptcha" ref={recaptcha} />
        {configFailed ? (
          <AdminLoginButton onClick={() => { setConfigFailed(false); setConfigRevision((value) => value + 1); }}>
            Try again
          </AdminLoginButton>
        ) : (
          <AdminLoginButton working={firebase === undefined || action === 'verify' || (action === 'send' && !sent)}
            disabled={busy || (sent && code.length !== 6)}>
            {firebase === undefined ? 'Connecting…' : !sent && action === 'send' ? 'Sending code…' :
              action === 'verify' ? 'Verifying…' : sent ? 'Verify and sign in' : 'Send code'}
          </AdminLoginButton>
        )}
        {sent && (
          <div className="admin-login-actions">
            <AdminLoginButton secondary disabled={busy} onClick={resetNumber}>Use another number</AdminLoginButton>
            <AdminLoginButton secondary working={action === 'send'} disabled={busy} onClick={() => void send()}>
              {action === 'send' ? 'Sending…' : 'Resend code'}
            </AdminLoginButton>
          </div>
        )}
      </form>
    </div>
  );
}
function StaffCodeStep({
  profile, onVerified, onSignOut,
}: {
  profile: Profile;
  onVerified: (profile: Profile) => void;
  onSignOut: () => Promise<void>;
}) {
  const check = profile.staffCheck!;
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [action, setAction] = useState<'send' | 'verify' | 'sign-out' | null>(null);
  const busy = action !== null;
  const sent = Boolean(notice);

  async function send() {
    if (busy || !check.hasEmail) return;
    setAction('send');
    setError('');
    try {
      const result = await api<{ sent: boolean; verified?: boolean; maskedEmail?: string }>(
        '/api/session', 'POST', { action: 'staff-code-request' },
      );
      if (result.verified) onVerified(await api<Profile>('/api/session'));
      else {
        setCode('');
        setNotice(`A new code was sent to ${result.maskedEmail ?? check.maskedEmail}.`);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not send the email code. Try again.');
    } finally {
      setAction(null);
    }
  }

  return (
    <div key={sent ? 'email-code' : 'email-start'} className="admin-login-step">
      <p className="admin-login-step-label">Staff verification</p>
      <h1 id="admin-login-title">{sent ? 'Enter your email code' : 'Check your email'}</h1>
      <p>{check.hasEmail ? (sent ? 'Enter the 6-digit code to finish signing in.' :
        `Send a verification code to ${check.maskedEmail} to continue.`) :
        'There is no email address on this account. Ask a Super Admin to add one, then sign in again.'}</p>
      <form className="stack" onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        if (!sent) return send();
        if (!/^[0-9]{6}$/.test(code)) return;
        setAction('verify');
        setError('');
        try {
          onVerified(await api<Profile>('/api/session', 'POST', { action: 'staff-code-verify', code }));
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : 'Could not verify the email code. Try again.');
        } finally {
          setAction(null);
        }
      }}>
        {notice && <p className="admin-login-notice" role="status">{notice}</p>}
        {sent && <VerificationCode label="Email code" value={code} busy={busy} invalid={Boolean(error)}
          onChange={(value) => { setCode(value); setError(''); }} />}
        {error && <AdminLoginAlert>{error}</AdminLoginAlert>}
        {check.hasEmail && (
          <AdminLoginButton working={action === 'verify' || (action === 'send' && !sent)}
            disabled={busy || (sent && code.length !== 6)}>
            {action === 'verify' ? 'Verifying…' : !sent && action === 'send' ? 'Sending email…' :
              sent ? 'Verify and continue' : 'Email me a code'}
          </AdminLoginButton>
        )}
        <div className="admin-login-actions">
          {sent && <AdminLoginButton secondary working={action === 'send'} disabled={busy}
            onClick={() => void send()}>{action === 'send' ? 'Sending…' : 'Resend code'}</AdminLoginButton>}
          <AdminLoginButton secondary working={action === 'sign-out'} disabled={busy} onClick={async () => {
            setAction('sign-out');
            try { await onSignOut(); } finally { setAction(null); }
          }}>{action === 'sign-out' ? 'Signing out…' : 'Sign out'}</AdminLoginButton>
        </div>
      </form>
    </div>
  );
}
function ActionDialog({
  action,
  onClose,
  onSaved,
  onExpired,
  setPending,
}: {
  action: Action;
  onClose: () => void;
  onSaved: (result: unknown) => void;
  onExpired: () => void;
  setPending: (value: boolean) => void;
}) {
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const inFlight = useRef(false);
  const [confirmation, setConfirmation] = useState<Record<string, string> | null>(null);
  const confirmationHeading = useRef<HTMLElement>(null);
  useEffect(() => {
    (confirmation ? confirmationHeading : title).current?.focus();
  }, [confirmation]);
  return (
    <div className="modal-backdrop">
      <section
        className="modal-content"
        role="dialog"
        aria-modal="true"
        aria-labelledby="action-title"
        onKeyDown={(event) => {
          if (event.key === 'Escape' && !busy) onClose();
        }}
      >
        <h2 id="action-title" tabIndex={-1} ref={title}>
          {action.title}
        </h2>
        {action.description && <p>{action.description}</p>}
        <form
          className="stack"
          aria-busy={busy}
          onSubmit={async (event) => {
            event.preventDefault();
            if (inFlight.current) return;
            const values = Object.fromEntries(
              new FormData(event.currentTarget).entries(),
            ) as Record<string, string>;
            if (action.confirmation && !confirmation) {
              setConfirmation(values);
              setError('');
              return;
            }
            inFlight.current = true;
            setBusy(true);
            setPending(true);
            setError('');
            try {
              const result = await action.submit(confirmation ?? values);
              onSaved(result);
            } catch (cause) {
              if (cause instanceof ApiError && cause.status === 401) onExpired();
              else if (cause instanceof ApiError && cause.status === 409)
                setError('This record changed while you were working. ' + cause.message);
              else setError(cause instanceof Error ? cause.message : 'Unable to save');
            } finally {
              inFlight.current = false;
              setBusy(false);
              setPending(false);
            }
          }}
        >
          <fieldset disabled={busy} className="stack" style={confirmation ? { display: 'none' } : undefined}>
            {action.fields.map((field) => (
              <label key={field.key}>
                {field.label}
                {field.optional && field.type !== 'checkbox' && (
                  <span className="optional"> · Optional</span>
                )}
                {field.type === 'checkbox' ? (
                  <input
                    type="checkbox"
                    name={field.key}
                    required={!field.optional}
                    defaultChecked={field.value === 'true'}
                  />
                ) : field.type === 'textarea' ? (
                  <textarea
                    name={field.key}
                    className="form-input"
                    rows={4}
                    required={!field.optional}
                    defaultValue={field.value ?? ''}
                    minLength={field.minLength}
                    maxLength={field.maxLength}
                  />
                ) : field.options || field.choices ? (
                  <select
                    name={field.key}
                    className="form-input"
                    defaultValue={field.value ?? field.choices?.[0]?.value ?? field.options?.[0]}
                    required={!field.optional}
                  >
                    {field.choices
                      ? field.choices.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))
                      : field.options?.map((value) => (
                          <option key={value} value={value}>
                            {label(value)}
                          </option>
                        ))}
                  </select>
                ) : (
                  <input
                    name={field.key}
                    className="form-input"
                    type={field.type ?? 'text'}
                    readOnly={field.readOnly}
                    required={!field.optional}
                    defaultValue={field.value ?? ''}
                    pattern={field.pattern}
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    minLength={field.minLength}
                    maxLength={field.maxLength}
                  />
                )}
              </label>
            ))}
          </fieldset>
          {confirmation && (
            <div role="status">
              <strong tabIndex={-1} ref={confirmationHeading}>
                {confirmation.newPhone ? 'Confirm phone number change' : 'Confirm role revocation'}
              </strong>
              <p>{action.confirmation}</p>
              {confirmation.member && confirmation.newPhone && (
                <p>Member {confirmation.member} · New number {confirmation.newPhone}</p>
              )}
            </div>
          )}
          {busy && <p role="status">Saving…</p>}
          {error && (
            <p role="alert" className="error-message">
              {error}
            </p>
          )}
          <div className="action-row">
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={onClose}>
              Cancel
            </button>
            {confirmation && (
              <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => setConfirmation(null)}>
                Edit details
              </button>
            )}
            <button className="btn btn-primary" disabled={busy}>
              {busy ? 'Saving…' : action.confirmation && !confirmation ? 'Review change' : (action.submitLabel ?? 'Save')}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
export default function AdminDashboard(): React.JSX.Element {
  const [profile, setProfile] = useState<Profile | null>(null),
    [booting, setBooting] = useState(true);
  const [tab, setTab] = useState<Tab>('overview'),
    [tenant, setTenant] = useState('GLOBAL');
  const [attentionCase, setAttentionCase] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarHoverExpanded, setSidebarHoverExpanded] = useState(false);
  const sidebarVisuallyCollapsed = sidebarCollapsed && !sidebarHoverExpanded;
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [expandedWorkspaces, setExpandedWorkspaces] = useState<Partial<Record<WorkspaceId, boolean>>>({});
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [portal, setPortal] = useState<'admin' | 'merchant' | null>(null);
  const [portalNotice, setPortalNotice] = useState<{ org: string; nonce: number } | null>(null);
  const notificationsTrigger = useRef<HTMLButtonElement>(null);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsError, setNotificationsError] = useState('');
  const [notificationsRevision, setNotificationsRevision] = useState(0);
  const mobileMenu = useRef<HTMLButtonElement>(null);
  const [organizations, setOrganizations] = useState<Organization[]>([]),
    [wardCounts, setWardCounts] = useState<Record<string, number | null>>({}),
    [view, setView] = useState<View>(empty);
  const [offset, setOffset] = useState(0),
    [status, setStatus] = useState(''),
    [search, setSearch] = useState(''),
    [searchText, setSearchText] = useState(''),
    [eventType, setEventType] = useState(''),
    [revision, setRevision] = useState(0),
    [managed, setManaged] = useState<string | null>(null),
    [wardsFor, setWardsFor] = useState<{ id: string; name: string } | null>(null),
    [orgSearch, setOrgSearch] = useState(''),
    [orgStatusFilter, setOrgStatusFilter] = useState<'ALL' | 'ACTIVE' | 'DRAFT' | 'PAUSED'>('ALL'),
    [orgTypeFilter, setOrgTypeFilter] = useState('ALL'),
    [orgViewMode, setOrgViewMode] = useState<'cards' | 'table'>('cards'),
    [orgMenu, setOrgMenu] = useState<{
      orgId: string;
      top?: number;
      bottom?: number;
      right: number;
    } | null>(null),
    [memberRoleFilter, setMemberRoleFilter] = useState('ALL'),
    [memberNocFilter, setMemberNocFilter] = useState('ALL'),
    [memberVerifiedOnly, setMemberVerifiedOnly] = useState(false),
    [drawerTab, setDrawerTab] = useState<'application' | 'roles' | 'skills'>('application'),
    [pendingSkillsModalOpen, setPendingSkillsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false),
    [pending, setPending] = useState(false),
    [error, setError] = useState(''),
    [notice, setNotice] = useState('');
  const [action, setAction] = useState<Action | null>(null),
    [detail, setDetail] = useState<{ membership: Membership; documents: Document[] } | null>(null);
  const epoch = useRef(0);
  const membershipReview = useRef<AbortController | null>(null);
  const lastTabByWorkspace = useRef<Partial<Record<WorkspaceId, Tab>>>({});
  const viewCache = useRef<Map<string, View>>(new Map());
  const [badgesReady, setBadgesReady] = useState(false);
  const [activityError, setActivityError] = useState('');
  const [activityScope, setActivityScope] = useState<string | null>(null);
  const [theme, setTheme] = useAdminTheme();
  const isGlobal = profile ? portal !== 'merchant' && globalAdmin(profile) : false;
  const dualPortal = Boolean(profile &&
    approved(profile).some((member) => member.roles.includes('MERCHANT')) &&
    approved(profile).some((member) => member.roles.some((role) => STAFF.includes(role))));
  const choosingPortal = dualPortal && portal === null;
  const isCoordinatorOnly = Boolean(
    profile &&
      portal !== 'merchant' &&
      !isGlobal &&
      coordinatorMembership(profile) &&
      !approved(profile).some((member) => member.roles.includes('MUNICIPALITY_ADMIN')),
  );
  const localRoles = profile
    ? (approved(profile).find((member) => member.organizationId === tenant)?.roles ?? [])
    : [];
  const canManageRoles = portal !== 'merchant' && (isGlobal || localRoles.includes('MUNICIPALITY_ADMIN'));
  const isStaffScope = portal !== 'merchant' && (isGlobal || localRoles.some((role) => STAFF.includes(role)));
  const isMerchantScope = portal === 'merchant' && localRoles.includes('MERCHANT');
  // Defer background sidebar badge fetches so the active screen gets all 6 browser HTTP sockets first.
  useEffect(() => {
    if (!profile || needsStaffCode(profile)) {
      setBadgesReady(false);
      return;
    }
    setBadgesReady(false);
    const timer = setTimeout(() => setBadgesReady(true), 700);
    return () => clearTimeout(timer);
  }, [profile, tenant]);

  const openSafetyAlerts = useOpenSafetyAlerts(
    badgesReady && profile && isStaffScope && tenant !== 'GLOBAL' ? tenant : null,
    revision,
  );
  const openComplaints = useOpenComplaints(
    badgesReady && Boolean(profile) && isStaffScope,
    tenant === 'GLOBAL' ? null : tenant,
    revision,
  );
  const waitingRestrictions = useWaitingRestrictions(
    badgesReady && Boolean(profile) && canManageRoles,
    tenant === 'GLOBAL' ? null : tenant,
    revision,
  );
  const waitingClosures = useWaitingClosures(
    badgesReady && Boolean(profile) && canManageRoles,
    tenant === 'GLOBAL' ? null : tenant,
    revision,
  );
  const waitingRecoveries = useWaitingRecoveries(
    badgesReady && Boolean(profile) && canManageRoles,
    isGlobal,
    tenant === 'GLOBAL' ? null : tenant,
    revision,
  );
  const pendingSkillReviews = usePendingSkillReviews(
    badgesReady && Boolean(profile) && isStaffScope,
    tenant === 'GLOBAL' ? null : tenant,
    revision,
  );
  const initialRoles = [
    ...OPERATIONS,
    ...(canManageRoles ? ['COORDINATOR'] : []),
    ...(isGlobal ? ['MUNICIPALITY_ADMIN'] : []),
  ];
  const tabs = PAGES.filter(
    (page) =>
      (isStaffScope || page.id === 'loyalty') &&
      (isGlobal || !page.centralOnly) &&
      (canManageRoles || !page.managersOnly),
  ).map((page) =>
    isCoordinatorOnly
      ? {
          ...page,
          text: page.coordinatorText ?? page.text,
          description: page.coordinatorDescription ?? page.description,
        }
      : page,
  );
  const [directoryLoading, setDirectoryLoading] = useState(false);
  const [directoryError, setDirectoryError] = useState('');
  const selectedOrg = organizations.find((organization) => organization.id === tenant);
  const page = tabs.find((item) => item.id === tab);
  const isMerchantOnly = !isStaffScope && isMerchantScope;
  const tabAlertCount = (id: Tab): number => {
    if (id === 'memberships') return pendingSkillReviews;
    if (id === 'safety') return openSafetyAlerts;
    if (id === 'complaints') return openComplaints;
    if (id === 'restrictions') return waitingRestrictions;
    if (id === 'closures') return waitingClosures;
    if (id === 'phone-recoveries') return waitingRecoveries;
    return 0;
  };
  const visibleWorkspaces = WORKSPACES.map((workspace) => {
    const visibleTabs = workspace.tabs
      .map((tabId) => tabs.find((item) => item.id === tabId))
      .filter((item): item is (typeof tabs)[number] => Boolean(item));
    const badgeCount = visibleTabs.reduce((sum, item) => sum + tabAlertCount(item.id), 0);
    return {
      ...workspace,
      displayLabel: isCoordinatorOnly && workspace.coordinatorLabel ? workspace.coordinatorLabel : workspace.label,
      displayDescription:
        isCoordinatorOnly && workspace.coordinatorDescription
          ? workspace.coordinatorDescription
          : workspace.description,
      visibleTabs,
      badgeCount,
    };
  }).filter((workspace) => workspace.visibleTabs.length > 0);
  const activeWorkspace =
    visibleWorkspaces.find((workspace) => workspace.visibleTabs.some((item) => item.id === tab)) ??
    visibleWorkspaces[0];
  const hasSidebarDropdown = (workspaceId: WorkspaceId, count: number) =>
    count > 1 && workspaceId !== 'home';
  useEffect(() => {
    if (!activeWorkspace) return;
    if (hasSidebarDropdown(activeWorkspace.id, activeWorkspace.visibleTabs.length)) {
      setExpandedWorkspaces((prev) =>
        prev[activeWorkspace.id] ? prev : { ...prev, [activeWorkspace.id]: true },
      );
    }
  }, [activeWorkspace?.id]);
  const nextApproval = view.metrics?.pendingSuperAdmins[0];
  const shownOrgs = organizations.filter(
    (organization) => tenant === 'GLOBAL' || organization.id === tenant,
  );
  const activeOrgsCount = shownOrgs.filter((o) => o.status === 'ACTIVE').length;
  const draftOrgsCount = shownOrgs.filter((o) => o.status === 'DRAFT').length;
  const pausedOrgsCount = shownOrgs.filter(
    (o) => o.status !== 'ACTIVE' && o.status !== 'DRAFT',
  ).length;
  const inactiveOrgsCount = shownOrgs.length - activeOrgsCount;
  const totalWardsCount =
    shownOrgs.length > 0 &&
    shownOrgs.every(
      (organization) =>
        wardCounts[organization.id] !== undefined && wardCounts[organization.id] !== null,
    )
      ? shownOrgs.reduce((total, organization) => total + (wardCounts[organization.id] ?? 0), 0)
      : null;
  const hasOrgFilters = Boolean(
    orgSearch.trim() || orgStatusFilter !== 'ALL' || orgTypeFilter !== 'ALL',
  );
  const filteredOrgs = shownOrgs.filter((organization) => {
    const matchesStatus =
      orgStatusFilter === 'ALL' ||
      (orgStatusFilter === 'ACTIVE' && organization.status === 'ACTIVE') ||
      (orgStatusFilter === 'DRAFT' && organization.status === 'DRAFT') ||
      (orgStatusFilter === 'PAUSED' &&
        organization.status !== 'ACTIVE' &&
        organization.status !== 'DRAFT');
    const matchesType = orgTypeFilter === 'ALL' || organization.type === orgTypeFilter;
    const q = orgSearch.trim().toLowerCase();
    if (!q) return matchesStatus && matchesType;
    const hay =
      `${organization.name} ${organization.code} ${organization.district} ${label(organization.type)} ${organization.branding?.appDisplayName ?? ''}`.toLowerCase();
    return matchesStatus && matchesType && hay.includes(q);
  });
  const focusedOrg =
    organizations.find((o) => o.id === (managed ?? wardsFor?.id ?? '')) ?? null;
  const menuOrg = orgMenu ? organizations.find((o) => o.id === orgMenu.orgId) ?? null : null;
  const pendingMembersOnPage = view.memberships.filter((m) =>
    ['APPLIED', 'PENDING_REVIEW'].includes(m.status),
  ).length;
  const activeMembersOnPage = view.memberships.filter((m) => m.status === 'APPROVED').length;
  const verifiedMembersOnPage = view.memberships.filter(
    (m) => m.user?.verifiedIdentity?.verificationStatus === 'VERIFIED',
  ).length;
  const hasMemberFilters = Boolean(
    status ||
      searchText.trim() ||
      memberRoleFilter !== 'ALL' ||
      memberNocFilter !== 'ALL' ||
      memberVerifiedOnly,
  );
  const filteredMemberships = view.memberships.filter((member) => {
    if (
      memberVerifiedOnly &&
      member.user?.verifiedIdentity?.verificationStatus !== 'VERIFIED'
    ) {
      return false;
    }
    if (memberRoleFilter !== 'ALL') {
      const activeRoles = member.roleGrants
        .filter((grant) => grant.status === 'ACTIVE')
        .map((grant) => grant.role);
      if (memberRoleFilter === 'NONE' && activeRoles.length > 0) return false;
      if (memberRoleFilter !== 'NONE' && !activeRoles.includes(memberRoleFilter)) return false;
    }
    if (memberNocFilter !== 'ALL') {
      if (memberNocFilter === 'NONE' && member.nocStatus) return false;
      if (memberNocFilter !== 'NONE' && member.nocStatus !== memberNocFilter) return false;
    }
    return true;
  });

  useEffect(() => {
    if (!orgMenu) return;
    const close = () => setOrgMenu(null);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOrgMenu(null);
    };
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [orgMenu]);

  function toggleOrgMenu(orgId: string, trigger: HTMLButtonElement) {
    if (orgMenu?.orgId === orgId) {
      setOrgMenu(null);
      return;
    }
    const rect = trigger.getBoundingClientRect();
    const right = Math.max(16, window.innerWidth - rect.right);
    const spaceBelow = window.innerHeight - rect.bottom;
    if (spaceBelow < 280 && rect.top > 280) {
      setOrgMenu({ orgId, bottom: window.innerHeight - rect.top + 6, right });
    } else {
      setOrgMenu({ orgId, top: rect.bottom + 6, right });
    }
  }

  function openBrandingEditor(organization: Organization) {
    setOrgMenu(null);
    openAction({
      title: `Edit branding: ${organization.name}`,
      submitLabel: 'Save branding',
      fields: [
        {
          key: 'appDisplayName',
          label: 'App display name',
          value: organization.branding?.appDisplayName ?? organization.name,
        },
        {
          key: 'primaryColor',
          label: 'Primary color',
          type: 'color',
          value: organization.branding?.primaryColor ?? '#2F63E6',
        },
        {
          key: 'secondaryColor',
          label: 'Secondary color',
          type: 'color',
          value: organization.branding?.secondaryColor ?? '#F59E0B',
        },
      ],
      submit: (values) =>
        backend(`/v1/organizations/${organization.id}/branding`, 'PUT', values),
    });
  }

  function openStatusEditor(organization: Organization) {
    setOrgMenu(null);
    openAction({
      title: `Change status: ${organization.name}`,
      submitLabel: 'Update status',
      fields: [
        {
          key: 'status',
          label: 'Status',
          options: ['ACTIVE', 'DRAFT', 'SUSPENDED', 'ARCHIVED'],
          value: organization.status,
        },
        { key: 'reason', label: 'Reason for status change' },
      ],
      submit: (values) =>
        backend(`/admin/organizations/${organization.id}/status`, 'PATCH', values),
    });
  }
  useEffect(() => {
    if (!profile || needsStaffCode(profile)) return;
    try {
      sessionStorage.setItem('timebank-dashboard:' + profile.id, JSON.stringify({
        tab, tenant, status, offset, portal, eventType: /^[A-Z0-9_]{1,80}$/.test(eventType) ? eventType : '',
      }));
    } catch {
      // Storage may be disabled. The dashboard still works in this tab.
    }
  }, [profile, tab, tenant, status, offset, eventType, portal]);

  function signedIn(next: Profile, selectedPortal?: 'admin' | 'merchant' | null, selectedOrg?: string) {
    closeMembershipReview();
    setAction(null);
    setSearch('');
    setSearchText('');
    setMenuOpen(false);
    epoch.current++;
    setProfile(next);
    setView(empty());
    setDetail(null);
    setError('');
    setNotice('');
    const staff = approved(next).filter((member) => member.roles.some((role) => STAFF.includes(role)));
    const merchants = approved(next).filter((member) => member.roles.includes('MERCHANT'));
    let saved: { tab?: Tab; tenant?: string; status?: string; offset?: number; eventType?: string; portal?: 'admin' | 'merchant' } = {};
    try {
      saved = JSON.parse(sessionStorage.getItem('timebank-dashboard:' + next.id) ?? '{}') ?? {};
    } catch {
      // Start with the default view when saved navigation is unavailable.
    }
    const requestedPortal = selectedPortal === undefined ? saved.portal : selectedPortal;
    const mode = staff.length && merchants.length
      ? requestedPortal === 'admin' || requestedPortal === 'merchant' ? requestedPortal : null
      : merchants.length ? 'merchant' : 'admin';
    setPortal(mode);
    const central = mode !== 'merchant' && globalAdmin(next);
    const memberships = mode === 'merchant' ? merchants : staff;
    const locked = mode !== 'merchant' && !central && !memberships.some((member) => member.roles.includes('MUNICIPALITY_ADMIN'))
      ? coordinatorMembership(next)?.organizationId : null;
    const preferredOrg = selectedOrg ?? (central && selectedPortal === 'admin' ? 'GLOBAL' : saved.tenant);
    const scoped = locked ?? (central && typeof preferredOrg === 'string'
      ? preferredOrg
      : memberships.find((member) => member.organizationId === preferredOrg)?.organizationId
        ?? (central ? 'GLOBAL' : memberships[0]?.organizationId ?? 'GLOBAL'));
    const roles = memberships.find((member) => member.organizationId === scoped)?.roles ?? [];
    const hasStaffScope = mode !== 'merchant' && (central || roles.some((role) => STAFF.includes(role)));
    const manager = central || roles.includes('MUNICIPALITY_ADMIN');
    const urlTab =
      typeof window !== 'undefined'
        ? (new URLSearchParams(window.location.search).get('tab') as Tab | null)
        : null;
    const restoreNavigation = selectedPortal === undefined || !staff.length || !merchants.length;
    const restored = PAGES.find(
      (item) =>
        restoreNavigation && item.id === (urlTab ?? saved.tab) &&
        (hasStaffScope || item.id === 'loyalty') &&
        (!item.centralOnly || central) &&
        (!item.managersOnly || manager),
    );
    const initialTab: Tab = restored?.id ?? (central ? 'overview' : hasStaffScope ? 'attention' : 'loyalty');
    setTenant(scoped);
    setTab(initialTab);
    lastTabByWorkspace.current[workspaceForTab(initialTab).id] = initialTab;
    syncUrlTab(initialTab, true);
    setStatus(restored && typeof saved.status === 'string' && /^[A-Z_]{1,30}$/.test(saved.status) ? saved.status : '');
    setEventType(restored && typeof saved.eventType === 'string' && /^[A-Z0-9_]{1,80}$/.test(saved.eventType) ? saved.eventType : '');
    setOffset(restored && Number.isSafeInteger(saved.offset) && saved.offset! >= 0 ? saved.offset! : 0);
  }
  const expired = useCallback(() => {
    epoch.current++;
    viewCache.current.clear();
    setProfile(null);
    setPortal(null);
    setOrganizations([]);
    setWardCounts({});
    setDirectoryError('');
    setView(empty());
    setDetail(null);
    setAction(null);
    setTenant('GLOBAL');
    setTab('overview');
    setSearch('');
    setSearchText('');
    setActivityError('');
    setNotice('');
    setError('');
    setNotificationsOpen(false);
    setNotifications([]);
  }, []);
  useEffect(() => {
    if (!notificationsOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
      notificationsTrigger.current?.focus();
    };
  }, [notificationsOpen]);
  useEffect(() => {
    if (!profile || (!notificationsOpen && !isMerchantScope)) return;
    const controller = new AbortController();
    if (notificationsOpen) setNotificationsLoading(true);
    setNotificationsError('');
    void backend<{ items: AdminNotification[] }>(
      '/notifications/inbox',
      'GET',
      undefined,
      controller.signal,
    )
      .then((result) => {
        if (!controller.signal.aborted) setNotifications(result.items);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        if (cause instanceof ApiError && cause.status === 401) {
          expired();
          return;
        }
        setNotificationsError(
          cause instanceof Error ? cause.message : 'Could not load notifications.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setNotificationsLoading(false);
      });
    return () => controller.abort();
  }, [notificationsOpen, notificationsRevision, profile, expired, isMerchantScope]);
  useEffect(() => {
    if (!isMerchantScope) return;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') setNotificationsRevision(n => n + 1);
    }, 60000);
    return () => clearInterval(timer);
  }, [isMerchantScope]);
  useEffect(() => {
    const controller = new AbortController();
    api<Profile>('/api/session', 'GET', undefined, controller.signal)
      .then((next) => {
        if (!controller.signal.aborted) signedIn(next);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted && (!(cause instanceof ApiError) || cause.status !== 401))
          setError(cause instanceof Error ? cause.message : 'Unable to load the session');
      })
      .finally(() => {
        if (!controller.signal.aborted) setBooting(false);
      });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (!profile || needsStaffCode(profile)) return;
    const controller = new AbortController();
    setDirectoryLoading(true);
    setDirectoryError('');
    void backend<{ data: Organization[] }>(
      isGlobal ? '/v1/organizations/manage' : '/v1/organizations',
      'GET', undefined, controller.signal,
    ).then(({ data }) => {
      if (controller.signal.aborted) return;
      const allowed = new Set(staffMemberships(profile)
        .filter((member) => portal === 'merchant'
          ? member.roles.includes('MERCHANT')
          : portal === 'admin' ? member.roles.some((role) => STAFF.includes(role)) : true)
        .map((member) => member.organizationId));
      const locked = isCoordinatorOnly ? coordinatorMembership(profile)?.organizationId : null;
      setOrganizations(isGlobal ? data : data.filter((org) =>
        allowed.has(org.id) && (!locked || org.id === locked)));
      if (isGlobal) setTenant((current) =>
        current === 'GLOBAL' || data.some((org) => org.id === current) ? current : 'GLOBAL');
    }).catch((cause: unknown) => {
      if (controller.signal.aborted) return;
      if (cause instanceof ApiError && cause.status === 401) expired();
      else {
        if (cause instanceof ApiError && cause.status === 403) setOrganizations([]);
        setDirectoryError('Could not load organizations.');
      }
    }).finally(() => {
      if (!controller.signal.aborted) setDirectoryLoading(false);
    });
    return () => controller.abort();
  }, [profile, isGlobal, isCoordinatorOnly, revision, expired, portal]);

  useEffect(() => {
    if (!profile || needsStaffCode(profile)) return;
    if (tab !== 'overview' && tab !== 'memberships' && tab !== 'audit') {
      setLoading(false);
      return;
    }
    const cacheKey = `${tab}:${tenant}:${status}:${search}:${eventType}:${offset}`;
    const cached = viewCache.current.get(cacheKey);
    if (cached) {
      setView(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    const controller = new AbortController();
    setError('');
    async function load() {
      let next = empty();
      const query = new URLSearchParams({ limit: '20', offset: String(offset) });
      if (tab === 'overview' && isGlobal) {
        const scope = tenant === 'GLOBAL' ? '' : '&organizationId=' + encodeURIComponent(tenant);
        const [metrics, activity, pendingQueue] = await Promise.allSettled([
          backend<Metrics>('/admin/overview', 'GET', undefined, controller.signal),
          backend<{ events: Audit[] }>(
            '/admin/audit-logs?limit=6&offset=0' + scope, 'GET', undefined, controller.signal,
          ),
          tenant !== 'GLOBAL'
            ? backend<{ memberships: Membership[]; total: number }>(
                `/organizations/${tenant}/memberships?status=APPLIED&limit=4&offset=0`,
                'GET',
                undefined,
                controller.signal,
              )
            : Promise.resolve({ memberships: [] as Membership[], total: 0 }),
        ]);
        if (controller.signal.aborted) return;
        if (
          (metrics.status === 'rejected' && metrics.reason instanceof ApiError && metrics.reason.status === 401) ||
          (activity.status === 'rejected' && activity.reason instanceof ApiError && activity.reason.status === 401) ||
          (pendingQueue.status === 'rejected' && pendingQueue.reason instanceof ApiError && pendingQueue.reason.status === 401)
        ) {
          expired();
          return;
        }
        if (metrics.status === 'fulfilled') next.metrics = metrics.value;
        else setError('Could not load platform totals.');
        if (pendingQueue.status === 'fulfilled') {
          next.memberships = pendingQueue.value.memberships;
        }
        let retainActivity = false;
        if (activity.status === 'fulfilled') {
          next.events = activity.value.events;
          setActivityError('');
        } else {
          const cause: unknown = activity.reason;
          retainActivity = !(cause instanceof ApiError && cause.status === 403);
          setActivityError('Could not load recent activity.');
        }
        setActivityScope(tenant);
        const retainMetrics = metrics.status === 'rejected' &&
          !(metrics.reason instanceof ApiError && metrics.reason.status === 403);
        setView((previous) => {
          const merged = {
            ...next,
            metrics: retainMetrics ? previous.metrics : next.metrics,
            events: retainActivity ? previous.events : next.events,
          };
          viewCache.current.set(cacheKey, merged);
          return merged;
        });
        return;
      }
      if (tab === 'memberships' && tenant !== 'GLOBAL') {
        if (status) query.set('status', status);
        if (search) query.set('search', search);
        next = {
          ...next,
          ...(await backend<{ memberships: Membership[]; total: number }>(
            `/organizations/${tenant}/memberships?${query}`,
            'GET',
            undefined,
            controller.signal,
          )),
        };
      }
      if (tab === 'audit' && isGlobal) {
        if (tenant !== 'GLOBAL') query.set('organizationId', tenant);
        if (eventType) query.set('eventType', eventType);
        next = {
          ...next,
          ...(await backend<{ events: Audit[]; total: number }>(
            `/admin/audit-logs?${query}`,
            'GET',
            undefined,
            controller.signal,
          )),
        };
      }
      if (!controller.signal.aborted) {
        viewCache.current.set(cacheKey, next);
        setView(next);
      }
    }
    load()
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        if (cause instanceof ApiError && cause.status === 401) expired();
        else {
          if (cause instanceof ApiError && cause.status === 403) setView(empty());
          setError('Could not load the latest records. Use Refresh data to retry.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [profile, tab, tenant, offset, status, search, eventType, revision, isGlobal, expired]);
  useEffect(() => {
    if (tab !== 'organizations' || !profile || organizations.length === 0) return;
    const controller = new AbortController();
    Promise.all(
      organizations.filter((org) => tenant === 'GLOBAL' || org.id === tenant).map(async (organization) => {
        try {
          const wards = await backend<Ward[]>(`/organizations/${organization.id}/wards/manage`,
            'GET', undefined, controller.signal);
          return [organization.id, wards.length] as const;
        } catch {
          return [organization.id, null] as const;
        }
      }),
    ).then((results) => {
      if (!controller.signal.aborted) setWardCounts((current) => ({ ...current, ...Object.fromEntries(results) }));
    });
    return () => controller.abort();
  }, [tab, profile, organizations, tenant]);
  // Search once typing pauses, not on every letter.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchText.trim());
      setOffset(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchText]);
  function changeScope(value: string) {
    if (value === tenant || (isCoordinatorOnly && value !== coordinatorMembership(profile!)?.organizationId)) return;
    closeMembershipReview();
    setTenant(value);
    setStatus('');
    setActivityError('');
    setAttentionCase('');
    if (
      !isGlobal &&
      !approved(profile!)
        .find((member) => member.organizationId === value)
        ?.roles.some((role) => STAFF.includes(role))
    )
      setTab('loyalty');
    setSearch('');
    setSearchText('');
    setOffset(0);
    setDetail(null);
    setView((previous) => tab === 'overview' && isGlobal ? { ...empty(), metrics: previous.metrics } : empty());
    setNotice('');
  }
  function syncUrlTab(nextTab: Tab, replace = false) {
    if (typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.get('tab') === nextTab) return;
      url.searchParams.set('tab', nextTab);
      if (replace) window.history.replaceState({ tab: nextTab }, '', url.toString());
      else window.history.pushState({ tab: nextTab }, '', url.toString());
    } catch {
      // Ignore history API restrictions in sandboxed embeds.
    }
  }
  useEffect(() => {
    if (!profile || needsStaffCode(profile)) return;
    function onPopState() {
      const param = new URLSearchParams(window.location.search).get('tab') as Tab | null;
      if (!param) return;
      if (tabs.some((item) => item.id === param) && param !== tab) {
        lastTabByWorkspace.current[workspaceForTab(param).id] = param;
        setTab(param);
        setDetail(null);
        setNotice('');
      }
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [profile, tabs, tab]);
  function changeTab(value: Tab) {
    closeMembershipReview();
    if (menuOpen) mobileMenu.current?.focus();
    setMenuOpen(false);
    lastTabByWorkspace.current[workspaceForTab(value).id] = value;
    syncUrlTab(value, false);
    if (value === tab && tab === 'overview') return;
    setTab(value);
    setActivityError('');
    setAttentionCase('');
    setStatus('');
    setSearch('');
    setSearchText('');
    setOffset(0);
    setDetail(null);
    const nextCacheKey = `${value}:${tenant}::::0`;
    setView(viewCache.current.get(nextCacheKey) ?? empty());
    setNotice('');
  }
  function selectWorkspace(workspaceId: WorkspaceId) {
    const targetWorkspace = visibleWorkspaces.find((workspace) => workspace.id === workspaceId);
    if (!targetWorkspace || targetWorkspace.visibleTabs.length === 0) return;
    const remembered = lastTabByWorkspace.current[workspaceId];
    const nextTab =
      remembered && targetWorkspace.visibleTabs.some((item) => item.id === remembered)
        ? remembered
        : targetWorkspace.visibleTabs[0]!.id;
    changeTab(nextTab);
  }
  function refreshDashboard() {
    setRevision((value) => value + 1);
    setNotificationsRevision((value) => value + 1);
  }
  const handleOperationsError = useCallback((cause: unknown) => {
    if (cause instanceof ApiError && cause.status === 401) expired();
  }, [expired]);
  function openAction(next: Action) {
    setAction(next);
    setError('');
    setNotice('');
  }
  function openAttentionCase(destination: AttentionDestination, id: string) {
    changeTab(destination);
    if (!id) return;
    if (destination === 'memberships') {
      void review({ id, organizationId: tenant });
    } else {
      setAttentionCase(id);
    }
  }
  function closeMembershipReview() {
    if (!membershipReview.current) return;
    membershipReview.current.abort();
    membershipReview.current = null;
    setPending(false);
  }
  async function review(member: Pick<Membership, 'id' | 'organizationId'>) {
    closeMembershipReview();
    setDrawerTab('application');
    const controller = new AbortController();
    membershipReview.current = controller;
    const current = epoch.current;
    setPending(true);
    setError('');
    try {
      const base = `/organizations/${member.organizationId}/memberships/${member.id}`;
      const [membership, documents] = await Promise.all([
        backend<Membership>(base, 'GET', undefined, controller.signal),
        backend<Document[]>(`${base}/documents`, 'GET', undefined, controller.signal),
      ]);
      if (!controller.signal.aborted && current === epoch.current) setDetail({ membership, documents });
    } catch (cause) {
      if (controller.signal.aborted || current !== epoch.current) return;
      if (cause instanceof ApiError && cause.status === 401) expired();
      else setError(cause instanceof Error ? cause.message : 'Unable to open membership');
    } finally {
      if (membershipReview.current === controller) {
        membershipReview.current = null;
        setPending(false);
      }
    }
  }
  async function signOut() {
    setPending(true);
    try {
      await api('/api/session', 'DELETE');
      if (profile) {
        try {
          sessionStorage.removeItem('timebank-dashboard:' + profile.id);
        } catch {
          // Navigation storage may be disabled in this browser.
        }
      }
      expired();
    } catch (cause) {
      expired();
      setError(
        'Signed out of this page. The server could not confirm session revocation. ' +
          (cause instanceof Error ? cause.message : 'Please try again when connected.'),
      );
    } finally {
      setPending(false);
    }
  }

  const showDashboardErrors = isGlobal && tab === 'overview';
  const profileRole = isMerchantOnly ? 'Merchant' : isGlobal
    ? 'Super Admin'
    : localRoles.includes('MUNICIPALITY_ADMIN')
      ? 'Municipality Admin'
      : isStaffScope ? 'Coordinator' : 'Merchant';
  const membershipBase = detail
    ? `/organizations/${detail.membership.organizationId}/memberships/${detail.membership.id}`
    : '';
  if (booting) return <AdminSessionLoading theme={theme ?? 'system'} />;
  if (!profile)
    return (
      <AdminSignInLayout theme={theme ?? 'light'} onThemeChange={setTheme}>
        <SignIn onSignedIn={(next) => signedIn(next, null)} />
        {error && <AdminLoginAlert>{error}</AdminLoginAlert>}
      </AdminSignInLayout>
    );
  if (needsStaffCode(profile))
    return (
      <AdminSignInLayout theme={theme ?? 'light'} onThemeChange={setTheme}>
        <StaffCodeStep
          profile={profile}
          onVerified={(next) => signedIn(next, null)}
          onSignOut={signOut}
        />
      </AdminSignInLayout>
    );
  if (choosingPortal) {
    return (
      <AdminSignInLayout theme={theme ?? 'light'} onThemeChange={setTheme}>
        <h1 id="admin-login-title">Choose your portal</h1>
        <div className="stack">
          <button type="button" className="btn btn-primary" onClick={() => signedIn(profile, 'admin')}>
            {globalAdmin(profile) ? 'Super Admin dashboard' : isCoordinatorOnly ? 'Coordinator dashboard' : 'Municipality Admin dashboard'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => signedIn(profile, 'merchant')}>
            Merchant portal
          </button>
          <button type="button" className="btn btn-secondary" disabled={pending} onClick={() => void signOut()}>
            Sign out
          </button>
        </div>
      </AdminSignInLayout>
    );
  }
  return (
    <div
      className="app-container"
      data-admin-theme={theme ?? 'light'}
      data-admin-home={activeWorkspace?.id === 'home' ? true : undefined}
      data-admin-overview={isGlobal && tab === 'overview' ? true : undefined}
      data-merchant-only={isMerchantOnly ? 'true' : undefined}
    >
      <aside
        className="sidebar"
        data-menu-open={menuOpen}
        data-collapsed={sidebarVisuallyCollapsed}
        data-hover-expanded={sidebarCollapsed && sidebarHoverExpanded ? 'true' : undefined}
        onMouseEnter={() => {
          if (sidebarCollapsed) setSidebarHoverExpanded(true);
        }}
        onMouseLeave={() => setSidebarHoverExpanded(false)}
        inert={action !== null || detail !== null || notificationsOpen}
      >
        <div className="brand-badge modern-brand-badge">
          <div className="brand-lockup">
            <div className="super-brand-lockup" aria-label="TimeBank Admin">
              <span className="super-brand-mark" aria-hidden="true">TB</span>
              {!sidebarVisuallyCollapsed && (
                <span className="super-brand-copy">
                  <span className="brand-title">TimeBank</span>
                  <span className="brand-subtitle">
                    {isGlobal ? 'Super Admin' : selectedOrg?.name ?? profileRole}
                  </span>
                </span>
              )}
            </div>
          </div>
          <button
            className="sidebar-collapse-toggle"
            type="button"
            aria-label={sidebarCollapsed ? 'Pin sidebar open' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Pin sidebar open' : 'Collapse sidebar (hover to expand)'}
            aria-expanded={!sidebarVisuallyCollapsed}
            aria-controls="dashboard-navigation"
            onClick={() => {
              setSidebarCollapsed((collapsed) => !collapsed);
              setSidebarHoverExpanded(false);
            }}
          >
            <Icon name={sidebarCollapsed ? 'panelLeftOpen' : 'panelLeftClose'} size={16} />
          </button>
        </div>
        <button
          className="sidebar-menu-toggle"
          type="button"
          ref={mobileMenu}
          aria-expanded={menuOpen}
          aria-controls="dashboard-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span>
            Menu <small>{activeWorkspace?.displayLabel ?? page?.text}</small>
          </span>
          <Icon name="chevronRight" />
        </button>
        <nav className="nav-group" id="dashboard-navigation" aria-label="Dashboard">
          {WORKSPACE_GROUPS.map((group, index) => {
            const items = visibleWorkspaces.filter((workspace) => workspace.group === group);
            if (items.length === 0) return null;
            const headingId = `dashboard-nav-group-${index}`;
            return (
              <div className="workspace-nav-section" key={group} role={group ? 'group' : undefined} aria-labelledby={group ? headingId : undefined}>
                {group && <div className="nav-section" id={headingId}>{group}</div>}
                {items.map((workspace) => {
                  const isActive = activeWorkspace?.id === workspace.id;
                  const useDropdown = hasSidebarDropdown(workspace.id, workspace.visibleTabs.length);
                  const isExpanded = Boolean(expandedWorkspaces[workspace.id]);
                  return (
                    <div key={workspace.id} className="sidebar-nav-group-item">
                      <button
                        type="button"
                        id={`nav-workspace-${workspace.id}`}
                        className={`nav-item ${isActive ? 'active' : ''}`}
                        aria-current={isActive ? 'page' : undefined}
                        aria-expanded={useDropdown ? isExpanded : undefined}
                        title={`${workspace.displayLabel}: ${workspace.displayDescription}`}
                        disabled={pending}
                        onClick={() => {
                          if (useDropdown && !sidebarVisuallyCollapsed) {
                            if (isActive) {
                              setExpandedWorkspaces((prev) => ({
                                ...prev,
                                [workspace.id]: !prev[workspace.id],
                              }));
                            } else {
                              setExpandedWorkspaces((prev) => ({
                                ...prev,
                                [workspace.id]: true,
                              }));
                              selectWorkspace(workspace.id);
                            }
                          } else {
                            selectWorkspace(workspace.id);
                          }
                        }}
                      >
                        <Icon name={workspace.icon} />
                        <span className="workspace-nav-label">{workspace.displayLabel}</span>
                        {workspace.badgeCount > 0 && (!useDropdown || !isExpanded || sidebarVisuallyCollapsed) && (
                          <span className="nav-alert-count" role="status">
                            {workspace.badgeCount}
                            <span className="sr-only"> pending</span>
                          </span>
                        )}
                        {useDropdown && (
                          <span className={`sidebar-caret ${isExpanded ? 'is-open' : ''}`} aria-hidden="true">
                            <Icon name="chevronDown" size={14} />
                          </span>
                        )}
                      </button>

                      {useDropdown && isExpanded && !sidebarVisuallyCollapsed && (
                        <div className="sidebar-dropdown" role="group" aria-label={`${workspace.displayLabel} sections`}>
                          {workspace.visibleTabs.map((subItem) => {
                            const subActive = tab === subItem.id;
                            const count = tabAlertCount(subItem.id);
                            const meta = SUBTAB_LABELS[subItem.id];
                            const subLabel =
                              isCoordinatorOnly && meta?.coordinatorLabel
                                ? meta.coordinatorLabel
                                : meta?.label ?? subItem.text;
                            return (
                              <button
                                key={subItem.id}
                                type="button"
                                id={`nav-sub-${subItem.id}`}
                                className={`sidebar-subitem ${subActive ? 'active' : ''}`}
                                aria-current={subActive ? 'page' : undefined}
                                disabled={pending}
                                onClick={() => changeTab(subItem.id)}
                              >
                                <span className="sidebar-subdot" aria-hidden="true" />
                                <span className="sidebar-sublabel">{subLabel}</span>
                                {count > 0 && (
                                  <span className="nav-alert-count" role="status">
                                    {count}
                                    <span className="sr-only"> pending</span>
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </nav>
        {!sidebarVisuallyCollapsed && (
          <div className="sidebar-utility">
            <button
              type="button"
              className="nav-item"
              onClick={() => setNotificationsOpen(true)}
            >
              <Icon name="bell" />
              <span className="workspace-nav-label">Notifications</span>
              {!isGlobal && notifications.length > 0 && (
                <span className="nav-alert-count">{notifications.length}</span>
              )}
            </button>
          </div>
        )}
        <div className="sidebar-bottom">
          <div className="sidebar-account" aria-label="Signed-in account">
            <span
              className="sidebar-account-avatar"
              title={`${profileRole}${phone(profile.phoneE164) ? ` · ${phone(profile.phoneE164)}` : ''}`}
            >
              <Icon name="user" size={17} />
            </span>
            <span className="sidebar-account-details">
              <strong>{profileRole}</strong>
              <small>{phone(profile.phoneE164)}</small>
            </span>
            <button
              type="button"
              className="sidebar-signout-btn"
              title="Sign out"
              aria-label="Sign out"
              disabled={pending}
              onClick={() => void signOut()}
            >
              <Icon name="logout" size={16} />
            </button>
          </div>
        </div>
      </aside>
      <div className="main-wrapper" inert={action !== null || detail !== null || notificationsOpen}>
        <header className="top-bar admin-topbar ls-header">
          <div className="top-bar-inner admin-unified-toolbar ls-header-inner">
            {/* Left: Workspace Icon Tile + Clickable Breadcrumb + Pending Pill */}
            <div className="ls-header-left">
              {isMerchantOnly ? (
                <div className="merchant-portal-brand">
                  <BrandMark size={26} variant="full" />
                </div>
              ) : (
                <div className="ls-breadcrumb" aria-label="Current location">
                  <span className="ls-header-badge-icon" aria-hidden="true">
                    <Icon name={activeWorkspace?.icon ?? page?.icon ?? 'overview'} size={17} />
                  </span>
                  <div className="ls-crumb-trail">
                    {activeWorkspace &&
                      SUBTAB_LABELS[tab]?.label &&
                      SUBTAB_LABELS[tab]?.label !== activeWorkspace.displayLabel && (
                        <>
                          <button
                            type="button"
                            className="ls-crumb-parent-btn"
                            onClick={() => selectWorkspace(activeWorkspace.id)}
                          >
                            {activeWorkspace.displayLabel}
                          </button>
                          <span className="ls-crumb-sep" aria-hidden="true">/</span>
                        </>
                      )}
                    <strong className="ls-crumb-current">
                      {SUBTAB_LABELS[tab]?.label ?? activeWorkspace?.displayLabel ?? page?.text ?? 'Dashboard'}
                    </strong>
                    {tabAlertCount(tab) > 0 && (
                      <span className="ls-pending-pill" role="status">
                        {tabAlertCount(tab)} pending
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Center: Command-Palette Quick Jump Search */}
            {!isMerchantOnly && (
              <div className="ls-header-center">
                <AdminPageSearch
                  pages={tabs}
                  disabled={pending || action !== null || detail !== null || notificationsOpen}
                  onSelect={changeTab}
                />
              </div>
            )}

            {/* Right: Municipality Scope Switcher + Utility Action Dock */}
            <div className="ls-header-right">
              <div className="scope-label">
                <span id="organization-scope-label" className="sr-only">Organization scope</span>
                {isCoordinatorOnly ? (
                  <div className="scope-select">
                    <div className="scope-select-trigger">
                      <span className="scope-current-icon"><Icon name="organizations" /></span>
                      <span className="scope-current-text">
                        <strong>{selectedOrg?.name ?? 'Organization'}</strong>
                      </span>
                    </div>
                  </div>
                ) : (
                  <OrganizationScopeSelect
                    organizations={organizations}
                    value={tenant}
                    includeGlobal={isGlobal}
                    disabled={pending || directoryLoading}
                    onChange={changeScope}
                  />
                )}
              </div>

              <span className="ls-header-divider" aria-hidden="true" />

              <div className="ls-header-actions">
                <button
                  type="button"
                  className={`ls-header-icon-btn ${loading ? 'is-spinning' : ''}`}
                  disabled={pending || loading || directoryLoading}
                  onClick={refreshDashboard}
                  aria-label="Refresh data"
                  title={loading ? 'Refreshing…' : 'Refresh data'}
                >
                  <Icon name="refresh" size={16} />
                </button>
                {dualPortal && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPortal(null)}>
                    Switch portal
                  </button>
                )}
                <AdminThemeButton theme={theme ?? 'light'} onChange={setTheme} />
                <button
                  className="ls-header-icon-btn ls-header-bell-btn"
                  ref={notificationsTrigger}
                  type="button"
                  title="Notifications"
                  aria-label="Notifications"
                  aria-expanded={notificationsOpen}
                  onClick={() => setNotificationsOpen(true)}
                >
                  <Icon name="bell" size={16} />
                  {!isGlobal && notifications.length > 0 && (
                    <span className="ls-bell-pill">{notifications.length}</span>
                  )}
                </button>
                <div className={isMerchantOnly ? '' : 'ls-header-profile-mobile-only'}>
                  <AdminProfileDropdown
                    role={profileRole}
                    phone={phone(profile.phoneE164)}
                    pending={pending}
                    onSignOut={signOut}
                  />
                </div>
              </div>
            </div>
          </div>
        </header>
        <main
          className={`content-body ${
            tab === 'wards' && tenant !== 'GLOBAL' && !isMerchantOnly
              ? 'pw-compact-body ls-map-body'
              : (activeWorkspace?.id === 'people' && !isMerchantOnly) || isMerchantOnly
                ? 'pw-compact-body'
                : ''
          }`}
          aria-busy={loading || pending || directoryLoading}
        >
          {isMerchantOnly || (tab === 'wards' && tenant !== 'GLOBAL') ? null : activeWorkspace?.id === 'people' ? (
            <div className="pw-top-strip">
              <div className="pw-top-title">
                <h1>
                  {SUBTAB_LABELS[tab]?.label ?? activeWorkspace.displayLabel}
                </h1>
                {selectedOrg && <span className="pw-top-org">{selectedOrg.name}</span>}
              </div>
              <nav
                className="pw-subtabs has-sidebar-dropdown"
                role="tablist"
                aria-label={`${activeWorkspace.displayLabel} sections`}
              >
                {activeWorkspace.visibleTabs.map((subItem) => {
                  const active = tab === subItem.id;
                  const count = tabAlertCount(subItem.id);
                  const meta = SUBTAB_LABELS[subItem.id];
                  const subLabel =
                    isCoordinatorOnly && meta?.coordinatorLabel
                      ? meta.coordinatorLabel
                      : meta?.label ?? subItem.text;
                  return (
                    <button
                      key={subItem.id}
                      type="button"
                      role="tab"
                      id={`subtab-${subItem.id}`}
                      aria-selected={active}
                      className={`pw-subtab ${active ? 'active' : ''}`}
                      disabled={pending}
                      onClick={() => changeTab(subItem.id)}
                    >
                      <Icon name={subItem.icon} size={14} />
                      <span>{subLabel}</span>
                      {count > 0 && (
                        <span className="workspace-subtab-badge" role="status">
                          {count}
                          <span className="sr-only"> pending</span>
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          ) : (
            <>
              <div className="page-title admin-content-heading workspace-heading workspace-heading-clean">
                <div>
                  {tab !== 'overview' && (
                    <span className="overview-eyebrow">
                      {isMerchantOnly ? 'Merchant portal' : activeWorkspace?.displayLabel ?? page?.text}
                    </span>
                  )}
                  <h1>
                    {isMerchantOnly
                      ? 'My Shop & Rewards'
                      : tab === 'overview'
                        ? 'Dashboard overview'
                        : activeWorkspace?.displayLabel ?? page?.text}
                  </h1>
                  <p>
                    {isMerchantOnly
                      ? 'Manage your shop profile, offers, and member reward claims.'
                      : tab === 'overview'
                        ? 'Review pending work and track participation across municipalities.'
                        : page?.description ?? activeWorkspace?.displayDescription}
                  </p>
                </div>
              </div>
              {!isMerchantOnly && activeWorkspace && activeWorkspace.visibleTabs.length > 1 && (
                <nav
                  className={`workspace-subtabs-bar ${
                    hasSidebarDropdown(activeWorkspace.id, activeWorkspace.visibleTabs.length)
                      ? 'has-sidebar-dropdown'
                      : ''
                  }`}
                  role="tablist"
                  aria-label={`${activeWorkspace.displayLabel} sections`}
                >
                  {activeWorkspace.visibleTabs.map((subItem) => {
                    const active = tab === subItem.id;
                    const count = tabAlertCount(subItem.id);
                    const meta = SUBTAB_LABELS[subItem.id];
                    const subLabel =
                      isCoordinatorOnly && meta?.coordinatorLabel
                        ? meta.coordinatorLabel
                        : meta?.label ?? subItem.text;
                    return (
                      <button
                        key={subItem.id}
                        type="button"
                        role="tab"
                        id={`subtab-${subItem.id}`}
                        aria-selected={active}
                        className={`workspace-subtab ${active ? 'active' : ''}`}
                        disabled={pending}
                        onClick={() => changeTab(subItem.id)}
                      >
                        <Icon name={subItem.icon} size={15} />
                        <span>{subLabel}</span>
                        {count > 0 && (
                          <span className="workspace-subtab-badge" role="status">
                            {count}
                            <span className="sr-only"> pending</span>
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              )}
            </>
          )}
          {showDashboardErrors && (directoryError || error) && (
            <div className="super-dashboard-error">
              <span className="super-icon-tile" data-accent="warning"><Icon name="complaints" size={18} /></span>
              <div role="alert">
                <strong>Some dashboard data could not load</strong>
                <p>{[directoryError, error].filter(Boolean).join(' ')}</p>
              </div>
              <button type="button" className="admin-control" onClick={refreshDashboard} disabled={loading || directoryLoading || pending}>
                <Icon name="refresh" size={15} /> Try again
              </button>
            </div>
          )}
          {!showDashboardErrors && directoryError && <p className="error-message" role="alert">{directoryError} Use Refresh data to retry.</p>}
          {!showDashboardErrors && error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="success-message" role="status">
              {notice}
            </p>
          )}
          {(loading || (directoryLoading && organizations.length === 0)) && (
            <AdminLoading>
              {tab === 'overview' ? (view.metrics ? 'Refreshing dashboard…' : 'Loading dashboard…') : 'Loading records…'}
            </AdminLoading>
          )}
          {tab === 'overview' && isGlobal && (
            <div className="ov-dashboard">
              {view.metrics && (() => {
                const metrics = view.metrics;
                const nextMember = view.memberships.find((member) =>
                  ['APPLIED', 'PENDING_REVIEW'].includes(member.status),
                );
                const totalPending = metrics.pendingMemberships + metrics.pendingSuperAdminCount;
                const creditBalance = metrics.totalBalanceCredits.toLocaleString('en-IN', {
                  maximumFractionDigits: 2,
                });
                const openMembershipsQueue = () => {
                  changeTab(tenant === 'GLOBAL' ? 'organizations' : 'memberships');
                  if (tenant !== 'GLOBAL') setStatus('APPLIED');
                };

                return (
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
                        <strong className="ov-metric-value">{metrics.pendingMemberships.toLocaleString('en-IN')}</strong>
                        <span className="ov-metric-detail">
                          {tenant === 'GLOBAL' ? 'Choose a municipality to review' : 'Applications awaiting verification'}
                        </span>
                      </button>

                      <section className="ov-hero-card" aria-label="Time credits">
                        <span className="ov-metric-head">
                          <span className="ov-icon"><Icon name="wallet" size={18} /></span>
                          <span>Time credits</span>
                        </span>
                        <strong className="ov-metric-value">{creditBalance}<small>hrs</small></strong>
                        <span className="ov-metric-detail">
                          {metrics.totalUniversalWallets.toLocaleString('en-IN')} wallets in the universal ledger
                        </span>
                      </section>

                      <button
                        type="button"
                        className="ov-hero-card"
                        onClick={() => changeTab('organizations')}
                        disabled={pending}
                      >
                        <span className="ov-metric-head">
                          <span className="ov-icon"><Icon name="organizations" size={18} /></span>
                          <span>Community members</span>
                          <Icon name="arrowRight" className="ov-card-arrow" size={16} />
                        </span>
                        <strong className="ov-metric-value">{metrics.totalUsers.toLocaleString('en-IN')}</strong>
                        <span className="ov-metric-detail">
                          {metrics.activeOrganizations.toLocaleString('en-IN')} of {metrics.totalOrganizations.toLocaleString('en-IN')} municipalities active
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
                                changeTab('memberships');
                                setStatus('APPLIED');
                                void review({ id: nextMember.id, organizationId: nextMember.organizationId });
                              }}
                            >
                              <span className="ov-icon"><Icon name="memberships" size={18} /></span>
                              <span className="ov-review-copy">
                                <strong>Member applications</strong>
                                <small>{nextMember
                                  ? nextMember.user?.fullName ?? 'Review next applicant'
                                  : 'Open membership queue'}</small>
                              </span>
                              <strong className="ov-review-count">{metrics.pendingMemberships.toLocaleString('en-IN')}</strong>
                            </button>
                          </li>
                          <li>
                            <button
                              className="ov-nr-row"
                              type="button"
                              disabled={!nextApproval || pending}
                              onClick={() => {
                                if (!nextApproval) return;
                                setTenant(nextApproval.organizationId);
                                changeTab('memberships');
                                void review({ id: nextApproval.membershipId, organizationId: nextApproval.organizationId });
                              }}
                            >
                              <span className="ov-icon"><Icon name="user" size={18} /></span>
                              <span className="ov-review-copy">
                                <strong>Super Admin approvals</strong>
                                <small>{nextApproval
                                  ? nextApproval.fullName ?? nextApproval.organizationName ?? 'Review next approver'
                                  : 'No pending approvals'}</small>
                              </span>
                              <strong className="ov-review-count">{metrics.pendingSuperAdminCount.toLocaleString('en-IN')}</strong>
                            </button>
                          </li>
                        </ul>

                        <button type="button" className="ov-pill-btn" onClick={openMembershipsQueue} disabled={pending}>
                          Open review queue <Icon name="arrowRight" size={14} />
                        </button>
                      </section>
                    </div>
                  </>
                );
              })()}

              <section className="ov-card ov-activity-card" aria-labelledby="activity-title">
                <header className="ov-section-head">
                  <div>
                    <h2 id="activity-title">Recent activity</h2>
                    <p>{selectedOrg?.name ?? (tenant === 'GLOBAL' ? 'All organizations' : 'Selected organization')}</p>
                  </div>
                  <button type="button" className="ov-pill-btn" onClick={() => changeTab('audit')}>
                    See all <Icon name="arrowRight" size={14} />
                  </button>
                </header>
                {activityScope !== tenant || loading ? (
                  <AdminLoading>{view.events.length ? 'Refreshing recent activity…' : 'Loading recent activity…'}</AdminLoading>
                ) : activityError ? (
                  <div className="ov-feed-state" data-accent="warning">
                    <Icon name="complaints" size={17} />
                    <p role="alert">
                      {activityError} {view.events.length > 0 && 'Showing the last loaded events.'}
                    </p>
                    {!directoryError && !error && (
                      <button type="button" className="ov-pill-btn" onClick={refreshDashboard} disabled={directoryLoading || pending}>Try again</button>
                    )}
                  </div>
                ) : view.events.length === 0 && (
                  <div className="ov-feed-state">
                    <Icon name="inbox" size={17} />
                    <p>No recent activity in this scope.</p>
                  </div>
                )}
                {activityScope === tenant && view.events.length > 0 && (
                  <ol className="ov-activity-list" role="list">
                    {view.events.slice(0, 6).map((event) => {
                      const icon = activityIcon(event.eventType);
                      const when = new Date(event.createdAt);
                      const organizationName = tenant === 'GLOBAL' && event.organizationId
                        ? organizations.find((organization) => organization.id === event.organizationId)?.name
                        : undefined;
                      return (
                        <li key={event.id} data-accent={icon}>
                          <span className="ov-activity-icon"><Icon name={icon} size={15} /></span>
                          <span className="ov-activity-copy">
                            <strong>{label(event.eventType)}</strong>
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
          )}
          {tab === 'attention' && (tenant === 'GLOBAL' ? (
            <section className="na-org-picker-card" aria-labelledby="na-picker-title">
              <div className="na-picker-head">
                <span className="na-picker-icon" aria-hidden="true">
                  <Icon name="organizations" size={20} />
                </span>
                <div>
                  <h2 id="na-picker-title">Select a municipality to inspect live queues</h2>
                  <p>Choose an organization below to view its safety alerts, volunteer dispatch, visit reviews, and pending applications.</p>
                </div>
              </div>
              {organizations.length > 0 ? (
                <div className="na-picker-grid">
                  {organizations.map((org) => (
                    <button
                      key={org.id}
                      type="button"
                      className="na-picker-item"
                      onClick={() => changeScope(org.id)}
                    >
                      <span className="na-picker-mark" aria-hidden="true">
                        <Icon name="organizations" size={18} />
                      </span>
                      <span className="na-picker-copy">
                        <strong>{org.name}</strong>
                        <small>{org.district} · {org.code}</small>
                      </span>
                      <span className="na-picker-cta">
                        Open queues <Icon name="arrowRight" size={14} />
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="help-text">No municipalities registered yet.</p>
              )}
            </section>
          ) : (
            <NeedsAttention key={tenant} organizationId={tenant} revision={revision} onOpen={openAttentionCase} onExpired={expired} />
          ))}
          {tab === 'instant-help' && (tenant === 'GLOBAL' ? (
            <section className="na-org-picker-card" aria-labelledby="ih-picker-title">
              <div className="na-picker-head">
                <span className="na-picker-icon" aria-hidden="true">
                  <Icon name="lightning" size={20} />
                </span>
                <div>
                  <h2 id="ih-picker-title">Select a municipality to review Instant Help</h2>
                  <p>Choose an organization below to verify volunteer Instant Help logs, inspect photos and voice notes, and award time credits.</p>
                </div>
              </div>
              {organizations.length > 0 ? (
                <div className="na-picker-grid">
                  {organizations.map((org) => (
                    <button
                      key={org.id}
                      type="button"
                      className="na-picker-item"
                      onClick={() => changeScope(org.id)}
                    >
                      <span className="na-picker-mark" aria-hidden="true">
                        <Icon name="organizations" size={18} />
                      </span>
                      <span className="na-picker-copy">
                        <strong>{org.name}</strong>
                        <small>{org.district} · {org.code}</small>
                      </span>
                      <span className="na-picker-cta">
                        Open Instant Help <Icon name="arrowRight" size={14} />
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="help-text">No municipalities registered yet.</p>
              )}
            </section>
          ) : (
            <InstantHelpReviews
              key={`${tenant}:${attentionCase}`}
              organizationId={tenant}
              initialCaseId={attentionCase}
              dashboardRevision={revision}
              onExpired={expired}
            />
          ))}
          {tab === 'requests' &&
            (tenant === 'GLOBAL' ? (
              <section className="na-org-picker-card" aria-labelledby="req-picker-title">
                <div className="na-picker-head">
                  <span className="na-picker-icon" aria-hidden="true">
                    <Icon name="requests" size={20} />
                  </span>
                  <div>
                    <h2 id="req-picker-title">Select a municipality for Requests &amp; Matching</h2>
                    <p>
                      Choose an organization below to review service requests, match volunteers, and monitor active visits.
                    </p>
                  </div>
                </div>
                {organizations.length > 0 ? (
                  <div className="na-picker-grid">
                    {organizations.map((org) => (
                      <button
                        key={org.id}
                        type="button"
                        className="na-picker-item"
                        onClick={() => changeScope(org.id)}
                      >
                        <span className="na-picker-mark" aria-hidden="true">
                          <Icon name="organizations" size={18} />
                        </span>
                        <span className="na-picker-copy">
                          <strong>{org.name}</strong>
                          <small>
                            {org.district} · {org.code}
                          </small>
                        </span>
                        <span className="na-picker-cta">
                          Open requests <Icon name="arrowRight" size={14} />
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="help-text">No municipalities registered yet.</p>
                )}
              </section>
            ) : (
              <CoordinatorRequests
                key={`${tenant}:${attentionCase}`}
                organizationId={tenant}
                viewerId={profile.id}
                initialCaseId={attentionCase}
                revision={revision}
                pending={pending}
                openAction={openAction}
                onExpired={expired}
              />
            ))}
          {tab === 'community' &&
            (tenant === 'GLOBAL' ? (
              <section className="na-org-picker-card" aria-labelledby="cu-picker-title">
                <div className="na-picker-head">
                  <span className="na-picker-icon" aria-hidden="true">
                    <Icon name="organizations" size={20} />
                  </span>
                  <div>
                    <h2 id="cu-picker-title">Select a municipality to manage Community Updates</h2>
                    <p>
                      Choose an organization below to publish announcements, moderate member posts, organize events, and track monthly impact goals.
                    </p>
                  </div>
                </div>
                {organizations.length > 0 ? (
                  <div className="na-picker-grid">
                    {organizations.map((org) => (
                      <button
                        key={org.id}
                        type="button"
                        className="na-picker-item"
                        onClick={() => changeScope(org.id)}
                      >
                        <span className="na-picker-mark" aria-hidden="true">
                          <Icon name="organizations" size={18} />
                        </span>
                        <span className="na-picker-copy">
                          <strong>{org.name}</strong>
                          <small>
                            {org.district} · {org.code}
                          </small>
                        </span>
                        <span className="na-picker-cta">
                          Open hub <Icon name="arrowRight" size={14} />
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="help-text">No municipalities registered yet.</p>
                )}
              </section>
            ) : (
              <CommunityAnnouncements key={tenant} organizationId={tenant} revision={revision} />
            ))}
          {tab === 'loyalty' && (
            <Loyalty
              key={tenant + ':' + (portalNotice?.nonce ?? 0)}
              openPortal={portalNotice?.org === tenant}
              organizationId={tenant === 'GLOBAL' ? null : tenant}
              organizations={organizations}
              onSelectOrganization={changeScope}
              isGlobal={isGlobal}
              canManage={canManageRoles}
              canProposeAwards={isStaffScope}
              isMerchant={isMerchantScope}
              dashboardRevision={revision}
              onExpired={expired}
            />
          )}
          {tab === 'safety' &&
            (tenant === 'GLOBAL' ? (
              <section className="na-org-picker-card" aria-labelledby="saf-picker-title">
                <div className="na-picker-head">
                  <span className="na-picker-icon" aria-hidden="true">
                    <Icon name="safety" size={20} />
                  </span>
                  <div>
                    <h2 id="saf-picker-title">Select a municipality to inspect Safety Alerts</h2>
                    <p>
                      Choose an organization below to monitor emergency-paused visits and record incident follow-ups.
                    </p>
                  </div>
                </div>
                {organizations.length > 0 ? (
                  <div className="na-picker-grid">
                    {organizations.map((org) => (
                      <button
                        key={org.id}
                        type="button"
                        className="na-picker-item"
                        onClick={() => changeScope(org.id)}
                      >
                        <span className="na-picker-mark" aria-hidden="true">
                          <Icon name="organizations" size={18} />
                        </span>
                        <span className="na-picker-copy">
                          <strong>{org.name}</strong>
                          <small>
                            {org.district} · {org.code}
                          </small>
                        </span>
                        <span className="na-picker-cta">
                          Open alerts <Icon name="arrowRight" size={14} />
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="help-text">No municipalities registered yet.</p>
                )}
              </section>
            ) : (
              <SafetyAlerts
                key={tenant}
                organizationId={tenant}
                initialCaseId={attentionCase}
                revision={revision}
                pending={pending}
                openAction={openAction}
                onExpired={expired}
              />
            ))}
          {tab === 'complaints' && (
            <Complaints
              key={tenant}
              organizationId={tenant === 'GLOBAL' ? null : tenant}
              isGlobal={isGlobal}
              revision={revision}
              pending={pending}
              openAction={openAction}
              onExpired={expired}
            />
          )}
          {tab === 'catalogue' && (
            <ServiceCatalogue
              key={tenant}
              organizationId={tenant === 'GLOBAL' ? null : tenant}
              publishOrganizations={organizations.filter((org) => org.status === 'ACTIVE')}
              isGlobal={isGlobal}
              canPropose={isStaffScope && tenant !== 'GLOBAL'}
              revision={revision}
              pending={pending}
              openAction={openAction}
              onExpired={expired}
            />
          )}
          {tab === 'credits' &&
            (tenant === 'GLOBAL' ? (
              <section className="na-org-picker-card" aria-labelledby="crd-picker-title">
                <div className="na-picker-head">
                  <span className="na-picker-icon" aria-hidden="true">
                    <Icon name="wallet" size={20} />
                  </span>
                  <div>
                    <h2 id="crd-picker-title">Select a municipality to manage Time Credits</h2>
                    <p>
                      Choose an organization below to manage community donation pools, inspect member wallets, and resolve credit reviews.
                    </p>
                  </div>
                </div>
                {organizations.length > 0 ? (
                  <div className="na-picker-grid">
                    {organizations.map((org) => (
                      <button
                        key={org.id}
                        type="button"
                        className="na-picker-item"
                        onClick={() => changeScope(org.id)}
                      >
                        <span className="na-picker-mark" aria-hidden="true">
                          <Icon name="organizations" size={18} />
                        </span>
                        <span className="na-picker-copy">
                          <strong>{org.name}</strong>
                          <small>
                            {org.district} · {org.code}
                          </small>
                        </span>
                        <span className="na-picker-cta">
                          Open ledger <Icon name="arrowRight" size={14} />
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="help-text">No municipalities registered yet.</p>
                )}
              </section>
            ) : (
              <TimeCredits
                key={tenant}
                organizationId={tenant}
                theme={theme ?? 'light'}
                userId={profile.id}
                roles={localRoles}
                isGlobal={isGlobal}
                revision={revision}
                pending={pending}
                openAction={openAction}
                onExpired={expired}
              />
            ))}
          {(tab === 'skills' || tab === 'operations') && (
            <ServiceOperations
              key={`skills-${tenant}`}
              mode="skills"
              organizationId={tenant === 'GLOBAL' ? null : tenant}
              organizations={organizations}
              onSelectOrganization={changeScope}
              isGlobal={isGlobal}
              dashboardRevision={revision}
              onError={handleOperationsError}
            />
          )}
          {tab === 'beneficiaries' && (
            <ServiceOperations
              key={`beneficiaries-${tenant}`}
              mode="beneficiaries"
              organizationId={tenant === 'GLOBAL' ? null : tenant}
              organizations={organizations}
              onSelectOrganization={changeScope}
              isGlobal={isGlobal}
              dashboardRevision={revision}
              onError={handleOperationsError}
            />
          )}
          {tab === 'wards' &&
            (tenant === 'GLOBAL' ? (
              <section className="na-org-picker-card" aria-labelledby="wards-picker-title">
                <div className="na-picker-head">
                  <span className="na-picker-icon" aria-hidden="true">
                    <Icon name="organizations" size={20} />
                  </span>
                  <div>
                    <h2 id="wards-picker-title">Select a municipality to manage Wards &amp; Zones</h2>
                    <p>
                      Choose an organization below to manage its ward directory, NOC signatories, and operational zones.
                    </p>
                  </div>
                </div>
                {organizations.length > 0 ? (
                  <div className="na-picker-grid">
                    {organizations.map((org) => (
                      <button
                        key={org.id}
                        type="button"
                        className="na-picker-item"
                        onClick={() => changeScope(org.id)}
                      >
                        <span className="na-picker-mark" aria-hidden="true">
                          <Icon name="organizations" size={18} />
                        </span>
                        <span className="na-picker-copy">
                          <strong>{org.name}</strong>
                          <small>
                            {org.district} · {org.code}
                          </small>
                        </span>
                        <span className="na-picker-cta">
                          Manage wards <Icon name="arrowRight" size={14} />
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="help-text">No municipalities registered yet.</p>
                )}
              </section>
            ) : (
              <WardsZonesExplorer
                key={`wards-explorer-${tenant}`}
                organizationId={tenant}
                organizationName={selectedOrg?.name ?? 'Municipality'}
                canEdit={isGlobal || localRoles.includes('MUNICIPALITY_ADMIN')}
                revision={revision}
                pending={pending}
                openAction={openAction}
                onExpired={expired}
              />
            ))}
          {tab === 'organizations' && (managed || wardsFor) && (
            <div className="org-subview-shell">
              <div className="na-card org-subview-bar">
                <div className="org-subview-left">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setManaged(null);
                      setWardsFor(null);
                    }}
                  >
                    <Icon name="chevronLeft" size={15} /> All organizations
                  </button>
                  <div className="org-subview-crumb">
                    <strong>{focusedOrg?.name ?? wardsFor?.name ?? 'Organization'}</strong>
                    {focusedOrg && (
                      <span>
                        {focusedOrg.code} · {focusedOrg.district} ·{' '}
                        {wardsFor ? 'Ward directory & NOC signatories' : 'API keys & mobile app builds'}
                      </span>
                    )}
                  </div>
                </div>

                {focusedOrg && (
                  <div className="ops-segmented-tabs sc-mode-tabs" role="tablist" aria-label="Organization detail view">
                    <button
                      type="button"
                      role="tab"
                      className="ops-segmented-tab"
                      aria-selected={Boolean(wardsFor)}
                      aria-pressed={Boolean(wardsFor)}
                      onClick={() => {
                        setManaged(null);
                        setWardsFor({ id: focusedOrg.id, name: focusedOrg.name });
                      }}
                    >
                      Wards ({wardCounts[focusedOrg.id] ?? '…'})
                    </button>
                    {isGlobal && (
                      <button
                        type="button"
                        role="tab"
                        className="ops-segmented-tab"
                        aria-selected={Boolean(managed)}
                        aria-pressed={Boolean(managed)}
                        onClick={() => {
                          setWardsFor(null);
                          setManaged(focusedOrg.id);
                        }}
                      >
                        Settings &amp; app builds
                      </button>
                    )}
                  </div>
                )}
              </div>

              {managed && (
                <ApiManagement
                  key={managed}
                  target={{ kind: 'organization', organizationId: managed, id: managed }}
                  onClose={() => setManaged(null)}
                  onChanged={() => setRevision((value) => value + 1)}
                  onError={(cause) => {
                    if (cause instanceof ApiError && cause.status === 401) expired();
                  }}
                />
              )}

              {wardsFor && (
                <WardsPanel
                  key={wardsFor.id}
                  organizationId={wardsFor.id}
                  organizationName={wardsFor.name}
                  canEdit={
                    isGlobal || (wardsFor.id === tenant && localRoles.includes('MUNICIPALITY_ADMIN'))
                  }
                  revision={revision}
                  pending={pending}
                  openAction={openAction}
                  onClose={() => setWardsFor(null)}
                  onExpired={expired}
                />
              )}
            </div>
          )}

          {tab === 'organizations' && !managed && !wardsFor && (
            <div className="org-ws-dashboard">
              {/* Row 1: Organizations Summary KPI Cards */}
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
                  onClick={() => setOrgStatusFilter('ALL')}
                >
                  <div className="kpi-card-header">
                    <span className="kpi-card-label">Total Chapters</span>
                    <div className="kpi-card-icon" aria-hidden="true">
                      <Icon name="organizations" size={18} />
                    </div>
                  </div>
                  <div className="kpi-card-body">
                    <strong className="kpi-card-value">{shownOrgs.length.toLocaleString('en-IN')}</strong>
                  </div>
                  <div className="kpi-card-footer">
                    <span className="kpi-card-pill">
                      <span className="kpi-pill-dot" aria-hidden="true" />
                      {tenant === 'GLOBAL' ? 'Registered municipalities' : 'Selected municipality'}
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
                  onClick={() =>
                    setOrgStatusFilter(orgStatusFilter === 'ACTIVE' ? 'ALL' : 'ACTIVE')
                  }
                >
                  <div className="kpi-card-header">
                    <span className="kpi-card-label">Active Organizations</span>
                    <div className="kpi-card-icon" aria-hidden="true">
                      <Icon name="check" size={18} />
                    </div>
                  </div>
                  <div className="kpi-card-body">
                    <strong className="kpi-card-value">{activeOrgsCount.toLocaleString('en-IN')}</strong>
                  </div>
                  <div className="kpi-card-footer">
                    <span className="kpi-card-pill">
                      <span className="kpi-pill-dot" aria-hidden="true" />
                      Live in mobile app &amp; ledger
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
                  onClick={() =>
                    setOrgStatusFilter(
                      draftOrgsCount > 0 && orgStatusFilter !== 'DRAFT'
                        ? 'DRAFT'
                        : pausedOrgsCount > 0 && orgStatusFilter !== 'PAUSED'
                          ? 'PAUSED'
                          : 'ALL',
                    )
                  }
                >
                  <div className="kpi-card-header">
                    <span className="kpi-card-label">Draft / Paused</span>
                    <div className="kpi-card-icon" aria-hidden="true">
                      <Icon name="clock" size={18} />
                    </div>
                  </div>
                  <div className="kpi-card-body">
                    <strong className="kpi-card-value">{inactiveOrgsCount.toLocaleString('en-IN')}</strong>
                  </div>
                  <div className="kpi-card-footer">
                    <span className="kpi-card-pill">
                      <span className="kpi-pill-dot" aria-hidden="true" />
                      {inactiveOrgsCount === 0
                        ? 'All chapters operational'
                        : `${draftOrgsCount} draft · ${pausedOrgsCount} suspended`}
                    </span>
                  </div>
                </button>

                <div
                  className="modern-kpi-card kpi-tone-purple"
                  style={
                    {
                      '--kpi-color': '#7c3aed',
                      '--kpi-glow': 'rgba(124, 58, 237, 0.10)',
                    } as React.CSSProperties
                  }
                >
                  <div className="kpi-card-header">
                    <span className="kpi-card-label">Configured Wards</span>
                    <div className="kpi-card-icon" aria-hidden="true">
                      <Icon name="globe" size={18} />
                    </div>
                  </div>
                  <div className="kpi-card-body">
                    <strong className="kpi-card-value">
                      {totalWardsCount !== null ? totalWardsCount.toLocaleString('en-IN') : '—'}
                    </strong>
                  </div>
                  <div className="kpi-card-footer">
                    <span className="kpi-card-pill">
                      <span className="kpi-pill-dot" aria-hidden="true" />
                      {tenant === 'GLOBAL' ? 'Across listed chapters' : 'In this municipality'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Row 2: Action & Layout Bar */}
              <div className="sc-action-bar">
                <div className="sc-bar-title">
                  <h2>Network Chapters &amp; Municipalities</h2>
                  <p>
                    Manage local chapters, ward directories, mobile app branding, and administrative access.
                  </p>
                </div>

                <div className="sc-bar-right">
                  <div className="sc-view-switch" role="group" aria-label="Organization display layout">
                    <button
                      type="button"
                      aria-pressed={orgViewMode === 'cards'}
                      onClick={() => setOrgViewMode('cards')}
                    >
                      Cards
                    </button>
                    <button
                      type="button"
                      aria-pressed={orgViewMode === 'table'}
                      onClick={() => setOrgViewMode('table')}
                    >
                      Table
                    </button>
                  </div>

                  {isGlobal && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={pending}
                      onClick={() =>
                        openAction({
                          title: 'Create organization',
                          description:
                            'Register a new municipality, corporation, or panchayat chapter on the shared time-credit network.',
                          submitLabel: 'Create organization',
                          fields: [
                            { key: 'code', label: 'Organization code (e.g. KOTTAKKAL)', pattern: '[A-Z0-9_-]{2,50}' },
                            { key: 'name', label: 'Organization name' },
                            { key: 'district', label: 'District' },
                            {
                              key: 'type',
                              label: 'Organization type',
                              options: [
                                'MUNICIPALITY',
                                'MUNICIPAL_CORPORATION',
                                'GRAMA_PANCHAYAT',
                                'SPECIAL_ADMINISTRATIVE_ZONE',
                              ],
                            },
                            { key: 'appDisplayName', label: 'Mobile app display name' },
                            {
                              key: 'primaryColor',
                              label: 'Primary brand color',
                              type: 'color',
                              value: '#2F63E6',
                            },
                            {
                              key: 'secondaryColor',
                              label: 'Secondary accent color',
                              type: 'color',
                              value: '#F59E0B',
                            },
                          ],
                          submit: (values) =>
                            backend('/v1/organizations', 'POST', {
                              code: values['code'],
                              name: values['name'],
                              district: values['district'],
                              type: values['type'],
                              branding: {
                                appDisplayName: values['appDisplayName'],
                                primaryColor: values['primaryColor'],
                                secondaryColor: values['secondaryColor'],
                              },
                            }),
                        })
                      }
                    >
                      <Icon name="plus" size={16} /> Create organization
                    </button>
                  )}
                </div>
              </div>

              {/* Row 3: Status Filter Strip & Search */}
              <div className="na-card sc-filter-card">
                <div className="sc-category-strip" role="group" aria-label="Filter organizations by status">
                  <button
                    type="button"
                    className="sc-cat-pill"
                    aria-pressed={orgStatusFilter === 'ALL'}
                    onClick={() => setOrgStatusFilter('ALL')}
                  >
                    All chapters <span>{shownOrgs.length}</span>
                  </button>
                  <button
                    type="button"
                    className="sc-cat-pill"
                    aria-pressed={orgStatusFilter === 'ACTIVE'}
                    onClick={() => setOrgStatusFilter('ACTIVE')}
                  >
                    Active <span>{activeOrgsCount}</span>
                  </button>
                  <button
                    type="button"
                    className="sc-cat-pill"
                    aria-pressed={orgStatusFilter === 'DRAFT'}
                    onClick={() => setOrgStatusFilter('DRAFT')}
                  >
                    Draft setup <span>{draftOrgsCount}</span>
                  </button>
                  <button
                    type="button"
                    className="sc-cat-pill"
                    aria-pressed={orgStatusFilter === 'PAUSED'}
                    onClick={() => setOrgStatusFilter('PAUSED')}
                  >
                    Suspended / Archived <span>{pausedOrgsCount}</span>
                  </button>
                </div>

                <div className="sc-filter-controls">
                  <div className="sc-search-box">
                    <Icon name="search" size={16} />
                    <input
                      type="search"
                      aria-label="Search organizations"
                      placeholder="Search by municipality name, code, district, or app name…"
                      value={orgSearch}
                      onChange={(e) => setOrgSearch(e.target.value)}
                    />
                    {orgSearch && (
                      <button
                        type="button"
                        className="sc-clear-icon"
                        title="Clear search"
                        aria-label="Clear search"
                        onClick={() => setOrgSearch('')}
                      >
                        <Icon name="close" size={14} />
                      </button>
                    )}
                  </div>

                  <div className="sc-dropdown-group">
                    <select
                      className="form-input"
                      aria-label="Organization type"
                      value={orgTypeFilter}
                      onChange={(e) => setOrgTypeFilter(e.target.value)}
                    >
                      <option value="ALL">All local body types</option>
                      <option value="MUNICIPALITY">Municipality</option>
                      <option value="MUNICIPAL_CORPORATION">Municipal Corporation</option>
                      <option value="GRAMA_PANCHAYAT">Grama Panchayat</option>
                      <option value="SPECIAL_ADMINISTRATIVE_ZONE">Special Admin Zone</option>
                    </select>

                    {hasOrgFilters && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setOrgSearch('');
                          setOrgStatusFilter('ALL');
                          setOrgTypeFilter('ALL');
                        }}
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  <span className="sc-match-count">
                    Showing <strong>{filteredOrgs.length}</strong> of {shownOrgs.length}
                  </span>
                </div>
              </div>

              {/* Empty State */}
              {filteredOrgs.length === 0 && (
                <div className="na-card na-all-clear">
                  <span className="na-clear-badge" aria-hidden="true">
                    <Icon name="organizations" size={22} />
                  </span>
                  <strong>
                    {hasOrgFilters
                      ? 'No organizations match your current filters'
                      : 'No organizations registered yet'}
                  </strong>
                  <p>
                    {hasOrgFilters
                      ? 'Try clearing your search query or switching back to All chapters.'
                      : 'Create your first municipality or panchayat chapter to configure wards, members, and services.'}
                  </p>
                  <div className="na-clear-actions">
                    {hasOrgFilters && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setOrgSearch('');
                          setOrgStatusFilter('ALL');
                          setOrgTypeFilter('ALL');
                        }}
                      >
                        Reset filters
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* CARDS VIEW (Default) */}
              {filteredOrgs.length > 0 && orgViewMode === 'cards' && (
                <div className="org-cards-grid">
                  {filteredOrgs.map((organization) => {
                    const primaryHex = organization.branding?.primaryColor || '#2f63e6';
                    const secondaryHex = organization.branding?.secondaryColor || '#f59e0b';
                    const wardCount = wardCounts[organization.id];
                    const isSelectedScope = tenant === organization.id;
                    const canManageWards =
                      isGlobal ||
                      (organization.id === tenant &&
                        (localRoles.includes('MUNICIPALITY_ADMIN') ||
                          localRoles.includes('COORDINATOR')));
                    const canEditBranding =
                      isGlobal ||
                      (organization.id === tenant && localRoles.includes('MUNICIPALITY_ADMIN'));
                    const statusTone =
                      organization.status === 'ACTIVE'
                        ? 'is-active'
                        : organization.status === 'DRAFT'
                          ? 'is-draft'
                          : organization.status === 'SUSPENDED'
                            ? 'is-paused'
                            : 'is-inactive';

                    return (
                      <article
                        key={organization.id}
                        className={`na-card org-ws-card${isSelectedScope ? ' is-selected-scope' : ''}`}
                        style={{ '--org-brand': primaryHex } as React.CSSProperties}
                      >
                        <div className="org-card-accent" aria-hidden="true" />

                        <header className="org-card-head">
                          <div className="org-card-identity">
                            <span
                              className="org-brand-emblem"
                              style={{
                                background: `color-mix(in srgb, ${primaryHex} 14%, var(--admin-panel))`,
                                borderColor: `color-mix(in srgb, ${primaryHex} 30%, var(--admin-line))`,
                                color: primaryHex,
                              }}
                              aria-hidden="true"
                            >
                              <Icon name="organizations" size={20} />
                            </span>
                            <div className="org-card-title-wrap">
                              <div className="org-card-name-row">
                                <h3>{organization.name}</h3>
                                {isSelectedScope && (
                                  <span className="org-scope-tag">Current scope</span>
                                )}
                              </div>
                              <div className="org-card-sub">
                                <code className="sc-code-tag">{organization.code}</code>
                                <span>{label(organization.type)}</span>
                              </div>
                            </div>
                          </div>

                          <span className={`sc-status-pill ${statusTone}`}>
                            <i aria-hidden="true" /> {label(organization.status)}
                          </span>
                        </header>

                        <div className="org-card-facts">
                          <div className="org-fact-box">
                            <span className="org-fact-label">District</span>
                            <strong>{organization.district}</strong>
                            <small>{label(organization.type)}</small>
                          </div>

                          <button
                            type="button"
                            className="org-fact-box is-interactive"
                            disabled={!canManageWards || pending}
                            onClick={() =>
                              setWardsFor({ id: organization.id, name: organization.name })
                            }
                          >
                            <span className="org-fact-label">Wards &amp; NOC</span>
                            <strong>
                              {wardCount !== undefined && wardCount !== null
                                ? `${wardCount} ${wardCount === 1 ? 'ward' : 'wards'}`
                                : 'Loading…'}
                            </strong>
                            <small>
                              {wardCount === 0 ? 'Click to add wards →' : 'Manage ward directory →'}
                            </small>
                          </button>

                          <button
                            type="button"
                            className="org-fact-box is-interactive"
                            disabled={!canEditBranding || pending}
                            onClick={() => openBrandingEditor(organization)}
                          >
                            <span className="org-fact-label">Mobile Branding</span>
                            {organization.branding ? (
                              <>
                                <div className="org-swatch-row">
                                  <span
                                    className="org-swatch-dot"
                                    style={{ background: primaryHex }}
                                    title={`Primary: ${primaryHex}`}
                                  />
                                  <span
                                    className="org-swatch-dot"
                                    style={{ background: secondaryHex }}
                                    title={`Secondary: ${secondaryHex}`}
                                  />
                                  <strong>{organization.branding.appDisplayName}</strong>
                                </div>
                                <small>Edit theme colors →</small>
                              </>
                            ) : (
                              <>
                                <strong>Not configured</strong>
                                <small>Set up app theme →</small>
                              </>
                            )}
                          </button>
                        </div>

                        <footer className="org-card-footer">
                          <div className="org-footer-bar">
                            <div className="org-footer-main">
                              {!isSelectedScope ? (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  disabled={pending}
                                  onClick={() => changeScope(organization.id)}
                                >
                                  Switch to chapter
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  disabled={pending}
                                  onClick={() => changeTab('memberships')}
                                >
                                  <Icon name="users" size={14} /> Members
                                </button>
                              )}

                              {canManageWards && (
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  disabled={pending}
                                  onClick={() =>
                                    setWardsFor({ id: organization.id, name: organization.name })
                                  }
                                >
                                  <Icon name="mapPin" size={14} /> Wards
                                  {wardCount !== undefined && wardCount !== null
                                    ? ` (${wardCount})`
                                    : ''}
                                </button>
                              )}
                            </div>

                            {(isGlobal || canEditBranding) && (
                              <button
                                type="button"
                                className="org-manage-trigger"
                                aria-haspopup="menu"
                                aria-expanded={orgMenu?.orgId === organization.id}
                                disabled={pending}
                                onClick={(e) => toggleOrgMenu(organization.id, e.currentTarget)}
                              >
                                <Icon name="sliders" size={14} />
                                <span>Manage</span>
                                <Icon name="chevronDown" size={13} />
                              </button>
                            )}
                          </div>
                        </footer>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* TABLE VIEW (Compact Mode) */}
              {filteredOrgs.length > 0 && orgViewMode === 'table' && (
                <div className="table-container glass-panel modern-table-container">
                  <table className="custom-table organization-table">
                    <thead>
                      <tr>
                        <th style={{ width: '26%' }}>Organization</th>
                        <th style={{ width: '16%' }}>District &amp; Type</th>
                        <th style={{ width: '14%' }}>Wards</th>
                        <th style={{ width: '18%' }}>App Branding</th>
                        <th style={{ width: '10%' }}>Status</th>
                        <th style={{ width: '16%', textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrgs.map((organization) => {
                        const wardCount = wardCounts[organization.id];
                        const isSelectedScope = tenant === organization.id;
                        const canManageWards =
                          isGlobal ||
                          (organization.id === tenant &&
                            (localRoles.includes('MUNICIPALITY_ADMIN') ||
                              localRoles.includes('COORDINATOR')));
                        const canEditBranding =
                          isGlobal ||
                          (organization.id === tenant &&
                            localRoles.includes('MUNICIPALITY_ADMIN'));
                        const statusTone =
                          organization.status === 'ACTIVE'
                            ? 'is-active'
                            : organization.status === 'DRAFT'
                              ? 'is-draft'
                              : organization.status === 'SUSPENDED'
                                ? 'is-paused'
                                : 'is-inactive';

                        return (
                          <tr key={organization.id}>
                            <td className="primary-cell">
                              <div className="organization-identity">
                                <span
                                  className="organization-mark"
                                  style={
                                    organization.branding?.primaryColor
                                      ? {
                                          color: organization.branding.primaryColor,
                                          borderColor: `color-mix(in srgb, ${organization.branding.primaryColor} 30%, var(--admin-line))`,
                                        }
                                      : undefined
                                  }
                                  aria-hidden="true"
                                >
                                  <Icon name="organizations" />
                                </span>
                                <span>
                                  <span className="org-table-name-row">
                                    <strong>{organization.name}</strong>
                                    {isSelectedScope && (
                                      <span className="org-scope-tag">Selected</span>
                                    )}
                                  </span>
                                  <span className="organization-code">{organization.code}</span>
                                </span>
                              </div>
                            </td>
                            <td>
                              <strong>{organization.district}</strong>
                              <div className="help-text">{label(organization.type)}</div>
                            </td>
                            <td>
                              {canManageWards ? (
                                <button
                                  type="button"
                                  className="org-inline-cell-btn"
                                  disabled={pending}
                                  onClick={() =>
                                    setWardsFor({ id: organization.id, name: organization.name })
                                  }
                                >
                                  <Icon name="mapPin" size={13} />
                                  <span>
                                    {wardCount !== undefined && wardCount !== null
                                      ? `${wardCount} ${wardCount === 1 ? 'ward' : 'wards'}`
                                      : '…'}
                                  </span>
                                </button>
                              ) : (
                                <span className="sc-spec-chip">
                                  {wardCount !== undefined && wardCount !== null
                                    ? `${wardCount} ${wardCount === 1 ? 'ward' : 'wards'}`
                                    : '…'}
                                </span>
                              )}
                            </td>
                            <td>
                              {organization.branding ? (
                                <button
                                  type="button"
                                  className="org-inline-branding-btn"
                                  disabled={!canEditBranding || pending}
                                  onClick={() => openBrandingEditor(organization)}
                                >
                                  <span
                                    className="swatch"
                                    style={{ background: organization.branding.primaryColor }}
                                    title={organization.branding.primaryColor}
                                  />
                                  <span
                                    className="swatch"
                                    style={{ background: organization.branding.secondaryColor }}
                                    title={organization.branding.secondaryColor}
                                  />
                                  <span>{organization.branding.appDisplayName}</span>
                                </button>
                              ) : canEditBranding ? (
                                <button
                                  type="button"
                                  className="org-inline-cell-btn is-muted"
                                  disabled={pending}
                                  onClick={() => openBrandingEditor(organization)}
                                >
                                  <Icon name="palette" size={13} />
                                  <span>Set up theme</span>
                                </button>
                              ) : (
                                <span className="branding-empty">
                                  <i />
                                  Not configured
                                </span>
                              )}
                            </td>
                            <td>
                              <span className={`sc-status-pill ${statusTone}`}>
                                <i aria-hidden="true" /> {label(organization.status)}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <div className="org-row-actions">
                                {!isSelectedScope ? (
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    disabled={pending}
                                    onClick={() => changeScope(organization.id)}
                                  >
                                    Switch
                                  </button>
                                ) : canManageWards ? (
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    disabled={pending}
                                    onClick={() =>
                                      setWardsFor({ id: organization.id, name: organization.name })
                                    }
                                  >
                                    <Icon name="mapPin" size={14} /> Wards
                                  </button>
                                ) : null}

                                {(isGlobal || canEditBranding || canManageWards) && (
                                  <button
                                    type="button"
                                    className="org-manage-trigger"
                                    aria-haspopup="menu"
                                    aria-expanded={orgMenu?.orgId === organization.id}
                                    disabled={pending}
                                    onClick={(e) => toggleOrgMenu(organization.id, e.currentTarget)}
                                  >
                                    <Icon name="sliders" size={14} />
                                    <span>Manage</span>
                                    <Icon name="chevronDown" size={13} />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Floating Organization Actions Popover Menu */}
              {orgMenu && menuOrg && (
                <>
                  <div
                    className="org-menu-backdrop"
                    aria-hidden="true"
                    onClick={() => setOrgMenu(null)}
                  />
                  <div
                    className="org-actions-popover"
                    role="menu"
                    aria-label={`Actions for ${menuOrg.name}`}
                    style={{
                      top: orgMenu.top,
                      bottom: orgMenu.bottom,
                      right: orgMenu.right,
                    }}
                  >
                    <div className="org-popover-header">
                      <strong>{menuOrg.name}</strong>
                      <span>{menuOrg.code} · Chapter settings</span>
                    </div>

                    {(isGlobal ||
                      (menuOrg.id === tenant &&
                        (localRoles.includes('MUNICIPALITY_ADMIN') ||
                          localRoles.includes('COORDINATOR')))) && (
                      <button
                        type="button"
                        role="menuitem"
                        className="org-popover-item"
                        onClick={() => {
                          setOrgMenu(null);
                          setWardsFor({ id: menuOrg.id, name: menuOrg.name });
                        }}
                      >
                        <span className="org-popover-icon">
                          <Icon name="mapPin" size={16} />
                        </span>
                        <div>
                          <strong>Manage wards</strong>
                          <small>Ward directory &amp; NOC signatories</small>
                        </div>
                      </button>
                    )}

                    {(isGlobal ||
                      (menuOrg.id === tenant && localRoles.includes('MUNICIPALITY_ADMIN'))) && (
                      <button
                        type="button"
                        role="menuitem"
                        className="org-popover-item"
                        onClick={() => openBrandingEditor(menuOrg)}
                      >
                        <span className="org-popover-icon">
                          <Icon name="palette" size={16} />
                        </span>
                        <div>
                          <strong>Mobile app branding</strong>
                          <small>Brand colors &amp; display name</small>
                        </div>
                      </button>
                    )}

                    {isGlobal && (
                      <>
                        <button
                          type="button"
                          role="menuitem"
                          className="org-popover-item"
                          onClick={() => {
                            setOrgMenu(null);
                            changeScope(menuOrg.id);
                            changeTab('memberships');
                            setStatus('APPROVED');
                          }}
                        >
                          <span className="org-popover-icon">
                            <Icon name="users" size={16} />
                          </span>
                          <div>
                            <strong>Municipality admins</strong>
                            <small>Assign or review chapter roles</small>
                          </div>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          className="org-popover-item"
                          onClick={() => {
                            setOrgMenu(null);
                            setManaged(menuOrg.id);
                          }}
                        >
                          <span className="org-popover-icon">
                            <Icon name="operations" size={16} />
                          </span>
                          <div>
                            <strong>API keys &amp; app builds</strong>
                            <small>Keys, webhooks &amp; mobile packages</small>
                          </div>
                        </button>

                        <div className="org-popover-divider" role="separator" />

                        <button
                          type="button"
                          role="menuitem"
                          className="org-popover-item is-warning-item"
                          onClick={() => openStatusEditor(menuOrg)}
                        >
                          <span className="org-popover-icon">
                            <Icon name="safety" size={16} />
                          </span>
                          <div>
                            <strong>Change chapter status</strong>
                            <small>Active, draft, suspended or archived</small>
                          </div>
                        </button>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
          {tab === 'memberships' && (
            <div className="mbr-dashboard">
              {tenant === 'GLOBAL' ? (
                <section className="na-org-picker-card" aria-labelledby="mbr-picker-title">
                  <div className="na-picker-head">
                    <span className="na-picker-icon" aria-hidden="true">
                      <Icon name="memberships" size={20} />
                    </span>
                    <div>
                      <h2 id="mbr-picker-title">Select a municipality to manage memberships</h2>
                      <p>
                        Choose an organization below to review applications, verify ward NOCs, and manage volunteer or staff roles.
                      </p>
                    </div>
                  </div>
                  {organizations.length > 0 ? (
                    <div className="na-picker-grid">
                      {organizations.map((org) => (
                        <button
                          key={org.id}
                          type="button"
                          className="na-picker-item"
                          onClick={() => changeScope(org.id)}
                        >
                          <span className="na-picker-mark" aria-hidden="true">
                            <Icon name="organizations" size={18} />
                          </span>
                          <span className="na-picker-copy">
                            <strong>{org.name}</strong>
                            <small>
                              {org.district} · {org.code}
                            </small>
                          </span>
                          <span className="na-picker-cta">
                            Open directory <Icon name="arrowRight" size={14} />
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="help-text">No municipalities registered yet.</p>
                  )}
                </section>
              ) : (
                <>
                  {/* Compact 4-Stat Flush Hairline Strip */}
                  <div className="pw-stat-strip" role="group" aria-label="Membership summary">
                    <button
                      type="button"
                      className={`pw-stat-cell ${status === '' && !memberVerifiedOnly ? 'is-selected' : ''}`}
                      onClick={() => {
                        setStatus('');
                        setMemberVerifiedOnly(false);
                        setOffset(0);
                      }}
                    >
                      <span className="pw-stat-label">Total members</span>
                      <strong className="pw-stat-value">{view.total.toLocaleString('en-IN')}</strong>
                    </button>

                    <button
                      type="button"
                      className={`pw-stat-cell is-amber ${status === 'APPLIED' ? 'is-selected' : ''}`}
                      onClick={() => {
                        setStatus(status === 'APPLIED' ? '' : 'APPLIED');
                        setOffset(0);
                      }}
                    >
                      <span className="pw-stat-label">Awaiting review</span>
                      <strong className="pw-stat-value">{pendingMembersOnPage.toLocaleString('en-IN')}</strong>
                    </button>

                    <button
                      type="button"
                      className={`pw-stat-cell is-emerald ${status === 'APPROVED' ? 'is-selected' : ''}`}
                      onClick={() => {
                        setStatus(status === 'APPROVED' ? '' : 'APPROVED');
                        setOffset(0);
                      }}
                    >
                      <span className="pw-stat-label">Active members</span>
                      <strong className="pw-stat-value">{activeMembersOnPage.toLocaleString('en-IN')}</strong>
                    </button>

                    <button
                      type="button"
                      className={`pw-stat-cell is-blue ${pendingSkillsModalOpen ? 'is-selected' : ''}`}
                      onClick={() => setPendingSkillsModalOpen(true)}
                    >
                      <span className="pw-stat-label">Pending skills</span>
                      <strong className="pw-stat-value">{pendingSkillReviews.toLocaleString('en-IN')}</strong>
                    </button>
                  </div>

                  {pendingSkillsModalOpen && (
                    <div
                      className="pw-modal-backdrop"
                      role="presentation"
                      onClick={(event) => {
                        if (event.target === event.currentTarget) setPendingSkillsModalOpen(false);
                      }}
                    >
                      <div
                        className="pw-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="pending-skills-modal-title"
                      >
                        <header className="pw-modal-head">
                          <div className="pw-modal-head-left">
                            <div className="pw-modal-avatar" aria-hidden="true">
                              <Icon name="check" size={18} />
                            </div>
                            <div className="pw-modal-title-block">
                              <h2 id="pending-skills-modal-title">Skill Reviews</h2>
                              <span className="pw-modal-sub">
                                Approve pending mobile skill requests or update a volunteer&apos;s skill manually.
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setPendingSkillsModalOpen(false)}
                          >
                            Close
                          </button>
                        </header>
                        <div className="pw-modal-body">
                          <ServiceOperations
                            key={`skills-modal-${tenant}`}
                            mode="skills"
                            organizationId={tenant === 'GLOBAL' ? null : tenant}
                            organizations={organizations}
                            onSelectOrganization={changeScope}
                            isGlobal={isGlobal}
                            dashboardRevision={revision}
                            onError={handleOperationsError}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Single-Row Compact Filter Toolbar */}
                  <div className="pw-filter-bar">
                    <div className="pw-status-pills" role="group" aria-label="Filter memberships by status">
                      {[
                        { value: '', text: 'All' },
                        { value: 'APPLIED', text: 'Applied' },
                        { value: 'PENDING_REVIEW', text: 'Pending' },
                        { value: 'APPROVED', text: 'Approved' },
                        { value: 'REJECTED', text: 'Rejected' },
                        { value: 'SUSPENDED', text: 'Suspended' },
                      ].map((item) => (
                        <button
                          key={item.value || 'ALL'}
                          type="button"
                          className="pw-pill-btn"
                          disabled={pending}
                          aria-pressed={status === item.value}
                          onClick={() => {
                            setStatus(item.value);
                            setOffset(0);
                          }}
                        >
                          {item.text}
                        </button>
                      ))}
                    </div>

                    <div className="pw-filter-right">
                      <div className="pw-search-wrap">
                        <Icon name="search" size={14} />
                        <input
                          type="search"
                          aria-label="Search memberships"
                          placeholder="Name, #ID, or phone…"
                          value={searchText}
                          onChange={(event) => setSearchText(event.target.value)}
                        />
                        {searchText && (
                          <button
                            type="button"
                            className="pw-clear-x"
                            title="Clear search"
                            aria-label="Clear search"
                            onClick={() => setSearchText('')}
                          >
                            <Icon name="close" size={13} />
                          </button>
                        )}
                      </div>

                      <select
                        className="pw-select"
                        aria-label="Filter by role"
                        value={memberRoleFilter}
                        onChange={(e) => setMemberRoleFilter(e.target.value)}
                      >
                        <option value="ALL">All roles</option>
                        <option value="VOLUNTEER">Volunteer</option>
                        <option value="BENEFICIARY">Beneficiary</option>
                        <option value="COORDINATOR">Coordinator</option>
                        <option value="MUNICIPALITY_ADMIN">Municipality Admin</option>
                        <option value="NONE">No role</option>
                      </select>

                      <select
                        className="pw-select"
                        aria-label="Filter by NOC status"
                        value={memberNocFilter}
                        onChange={(e) => setMemberNocFilter(e.target.value)}
                      >
                        <option value="ALL">All NOC</option>
                        <option value="APPROVED">NOC accepted</option>
                        <option value="PENDING">NOC pending</option>
                        <option value="REJECTED">NOC rejected</option>
                        <option value="NONE">No NOC</option>
                      </select>

                      {hasMemberFilters && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setStatus('');
                            setSearchText('');
                            setMemberRoleFilter('ALL');
                            setMemberNocFilter('ALL');
                            setMemberVerifiedOnly(false);
                            setOffset(0);
                          }}
                        >
                          Reset
                        </button>
                      )}

                      <span className="pw-count-meta">
                        <strong>{filteredMemberships.length}</strong>/{view.total.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  {/* Onboardly-Style Floating Rounded Member Rows with Profile Photos */}
                  <div className="ob-list-wrap">
                    <div className="ob-list-header" aria-hidden="true">
                      <span>Member Name</span>
                      <span>Ward &amp; NOC</span>
                      <span>Role</span>
                      <span>Status</span>
                      <span style={{ textAlign: 'right' }}>Action</span>
                    </div>

                    <div className="ob-list-rows" role="list" aria-label="Organization members">
                      {filteredMemberships.map((member) => {
                        const isPendingReview = ['APPLIED', 'PENDING_REVIEW'].includes(
                          member.status,
                        );
                        const isApproved = member.status === 'APPROVED';
                        const avatarTone: 'approved' | 'pending' | 'muted' = isApproved
                          ? 'approved'
                          : isPendingReview
                            ? 'pending'
                            : 'muted';
                        const activeRoles = member.roleGrants.filter(
                          (grant) => grant.status === 'ACTIVE',
                        );
                        const pendingRoles = member.roleGrants.filter(
                          (grant) => grant.status === 'PENDING_APPROVAL',
                        );
                        const primaryRole = activeRoles[0]?.role ?? pendingRoles[0]?.role ?? null;
                        const extraRoleCount =
                          Math.max(0, activeRoles.length + pendingRoles.length - 1);
                        const nocClass =
                          member.nocStatus === 'APPROVED'
                            ? 'is-green'
                            : member.nocStatus === 'PENDING'
                              ? 'is-yellow'
                              : 'is-red';
                        const nocShort =
                          member.nocStatus === 'APPROVED'
                            ? 'Accepted'
                            : member.nocStatus === 'PENDING'
                              ? 'Pending'
                              : member.nocStatus === 'REJECTED'
                                ? 'Rejected'
                                : 'Missing';
                        const statusClass = isApproved
                          ? 'is-green'
                          : isPendingReview
                            ? 'is-yellow'
                            : 'is-red';
                        const displayName = member.user?.fullName || 'Name pending';

                        return (
                          <div
                            key={member.id}
                            role="listitem"
                            tabIndex={0}
                            className="ob-member-row"
                            onClick={() => review(member)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                review(member);
                              }
                            }}
                          >
                            <div className="ob-col-member">
                              <MemberAvatar
                                organizationId={tenant}
                                membershipId={member.id}
                                photoVersion={member.user?.profilePhotoId}
                                name={displayName}
                                tone={avatarTone}
                              />
                              <div className="ob-member-copy">
                                <div className="ob-member-name-line">
                                  <strong>{displayName}</strong>
                                  {member.membershipNumber && (
                                    <code className="ob-member-num">#{member.membershipNumber}</code>
                                  )}
                                </div>
                                <span className="ob-member-sub mono">
                                  {phone(member.user?.phoneE164) ?? 'Unknown phone'}
                                </span>
                              </div>
                            </div>

                            <div className="ob-col-timeline">
                              <span
                                className={`ob-tl-left ${member.ward ? '' : 'is-red'}`}
                              >
                                {member.ward ? `Ward ${member.ward.wardNumber}` : 'No ward'}
                              </span>
                              <span className="ob-tl-bridge" aria-hidden="true">
                                <i className="ob-tl-dot" />
                                <span className="ob-tl-line" />
                                <span className="ob-tl-mid">NOC</span>
                                <span className="ob-tl-line" />
                                <i className="ob-tl-dot" />
                              </span>
                              <span className={`ob-tl-right ${nocClass}`}>{nocShort}</span>
                            </div>

                            <div className="ob-col-role">
                              {primaryRole ? (
                                <span className="ob-role-text">
                                  <span className="ob-role-prefix">
                                    {pendingRoles.length > 0 && activeRoles.length === 0
                                      ? 'Req'
                                      : 'TB'}
                                  </span>
                                  <strong>{label(primaryRole)}</strong>
                                  {extraRoleCount > 0 && (
                                    <span className="ob-role-more">+{extraRoleCount}</span>
                                  )}
                                </span>
                              ) : (
                                <span className="ob-role-prefix">No role yet</span>
                              )}
                            </div>

                            <div className="ob-col-status">
                              <span className={`ob-status-text ${statusClass}`}>
                                <i aria-hidden="true" />
                                {label(member.status)}
                              </span>
                            </div>

                            <div
                              className="ob-col-action"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                className={`btn btn-sm ${isPendingReview ? 'btn-primary' : 'btn-secondary'}`}
                                disabled={pending}
                                onClick={() => review(member)}
                              >
                                {isPendingReview ? 'Review' : 'Manage'}
                              </button>
                            </div>
                          </div>
                        );
                      })}

                      {!loading && !error && filteredMemberships.length === 0 && (
                        <div className="ob-member-row" style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
                          <strong>
                            {hasMemberFilters
                              ? 'No members match these filters'
                              : 'No members in this municipality yet'}
                          </strong>
                          {hasMemberFilters && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => {
                                setStatus('');
                                setSearchText('');
                                setMemberRoleFilter('ALL');
                                setMemberNocFilter('ALL');
                                setMemberVerifiedOnly(false);
                                setOffset(0);
                              }}
                            >
                              Reset filters
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}

              {detail &&
                // Rendered on <body> so it stays usable while the page behind is inert.
                createPortal(
                  (() => {
                    const m = detail.membership;
                    const isPendingApp = ['APPLIED', 'PENDING_REVIEW'].includes(m.status);
                    const recoveryMember = m.membershipNumber || m.user?.phoneE164;
                    const isIdVerified =
                      m.user?.verifiedIdentity?.verificationStatus === 'VERIFIED';
                    const activeRoles = m.roleGrants.filter((grant) => grant.status === 'ACTIVE');
                    const pendingRoles = m.roleGrants.filter(
                      (grant) => grant.status === 'PENDING_APPROVAL',
                    );
                    const extraDocs = detail.documents.filter((d) => d.documentType !== 'WARD_NOC');
                    const orgLabel =
                      organizations.find((o) => o.id === m.organizationId)?.name ??
                      selectedOrg?.name ??
                      'Municipality';
                    const statusTone =
                      m.status === 'APPROVED'
                        ? 'is-active'
                        : isPendingApp
                          ? 'is-paused'
                          : m.status === 'SUSPENDED'
                            ? 'is-inactive'
                            : 'is-draft';

                    return (
                      <div
                        className="pw-modal-backdrop"
                        data-admin-theme={theme ?? 'light'}
                        onClick={(event) => {
                          if (event.target === event.currentTarget && !pending) setDetail(null);
                        }}
                      >
                        <div
                          className="pw-modal"
                          role="dialog"
                          aria-modal="true"
                          aria-labelledby="membership-title"
                          inert={action !== null}
                          onKeyDown={(event) => {
                            if (event.key === 'Escape' && !pending) setDetail(null);
                          }}
                        >
                          {/* Compact Modal Header Strip */}
                          <div className="pw-modal-header">
                            <div className="pw-modal-identity">
                              <MemberAvatar
                                organizationId={tenant}
                                membershipId={m.id}
                                photoVersion={m.user?.profilePhotoId}
                                name={m.user?.fullName || m.membershipNumber || 'Member'}
                                tone={m.status === 'APPROVED' ? 'approved' : 'pending'}
                                size="modal"
                              />
                              <div className="pw-modal-title-group">
                                <div className="pw-modal-title-row">
                                  <h2 id="membership-title">
                                    {m.user?.fullName ?? phone(m.user?.phoneE164) ?? 'Member'}
                                  </h2>
                                  <button
                                    type="button"
                                    className="pw-inline-edit-btn"
                                    onClick={() =>
                                      openAction({
                                        title: 'Edit member name',
                                        description: 'Their full name as it appears on their ID.',
                                        fields: [
                                          {
                                            key: 'fullName',
                                            label: 'Full name',
                                            value: m.user?.fullName ?? '',
                                            minLength: 2,
                                            maxLength: 100,
                                          },
                                        ],
                                        submit: (values) =>
                                          backend(`${membershipBase}/name`, 'PATCH', values),
                                        successMessage: () => 'Name saved.',
                                      })
                                    }
                                  >
                                    Edit
                                  </button>
                                  <span className={`sc-status-pill ${statusTone}`}>
                                    <i aria-hidden="true" /> {label(m.status)}
                                  </span>
                                  {isIdVerified && (
                                    <span className="mbr-verified-pill">
                                      <Icon name="check" size={11} /> ID verified
                                    </span>
                                  )}
                                </div>
                                <div className="pw-modal-submeta">
                                  <span>{orgLabel}</span>
                                  {m.membershipNumber && (
                                    <code className="mono">#{m.membershipNumber}</code>
                                  )}
                                  {m.user?.phoneE164 && (
                                    <span className="mono">{phone(m.user.phoneE164)}</span>
                                  )}
                                  {recoveryMember && isStaffScope && m.userId !== profile.id &&
                                    ['APPROVED', 'SUSPENDED'].includes(m.status) && (
                                      <button
                                        type="button"
                                        className="pw-inline-edit-btn"
                                        disabled={pending}
                                        onClick={() => openAction(phoneChangeAction(m.organizationId, recoveryMember))}
                                      >
                                        Change phone number
                                      </button>
                                    )}
                                </div>
                              </div>
                            </div>
                            <button
                              className="icon-button pw-modal-close"
                              aria-label="Close member modal"
                              title="Close"
                              disabled={pending}
                              autoFocus
                              onClick={() => setDetail(null)}
                            >
                              <Icon name="close" size={16} />
                            </button>
                          </div>

                          {/* Flush 3-Tab Strip */}
                          <div
                            className="pw-modal-tabs"
                            role="tablist"
                            aria-label="Member review sections"
                          >
                            <button
                              type="button"
                              role="tab"
                              className={`pw-modal-tab ${drawerTab === 'application' ? 'active' : ''}`}
                              aria-selected={drawerTab === 'application'}
                              onClick={() => setDrawerTab('application')}
                            >
                              Overview &amp; NOC
                            </button>
                            <button
                              type="button"
                              role="tab"
                              className={`pw-modal-tab ${drawerTab === 'roles' ? 'active' : ''}`}
                              aria-selected={drawerTab === 'roles'}
                              onClick={() => setDrawerTab('roles')}
                            >
                              Roles &amp; Account
                              {activeRoles.length + pendingRoles.length > 0 && (
                                <span className="pw-modal-tab-count">
                                  {activeRoles.length + pendingRoles.length}
                                </span>
                              )}
                            </button>
                            <button
                              type="button"
                              role="tab"
                              className={`pw-modal-tab ${drawerTab === 'skills' ? 'active' : ''}`}
                              aria-selected={drawerTab === 'skills'}
                              onClick={() => setDrawerTab('skills')}
                            >
                              Skills
                            </button>
                          </div>

                          <div className="pw-modal-body">
                            {drawerTab === 'application' ? (
                              <div className="pw-modal-grid">
                                <div className="pw-modal-col">
                                {/* Connected 3-Step Verification Pipeline */}
                                {isPendingApp && (
                                  <div className="mbr-pipeline" aria-label="Onboarding verification steps">
                                    <div className="mbr-pipe-step is-done">
                                      <span className="mbr-pipe-badge" aria-hidden="true">
                                        <Icon name="check" size={13} />
                                      </span>
                                      <div className="mbr-pipe-copy">
                                        <strong>Identity &amp; Phone</strong>
                                        <small>
                                          {isIdVerified ? 'Gov ID verified' : 'Phone verified'}
                                        </small>
                                      </div>
                                    </div>

                                    <div
                                      className={`mbr-pipe-line ${m.noc ? 'is-done' : ''}`}
                                      aria-hidden="true"
                                    />

                                    <div
                                      className={`mbr-pipe-step ${m.noc?.status === 'APPROVED' ? 'is-done' : m.noc ? 'is-active' : 'is-waiting'}`}
                                    >
                                      <span className="mbr-pipe-badge" aria-hidden="true">
                                        <Icon
                                          name={
                                            m.noc?.status === 'APPROVED'
                                              ? 'check'
                                              : m.noc
                                                ? 'audit'
                                                : 'clock'
                                          }
                                          size={13}
                                        />
                                      </span>
                                      <div className="mbr-pipe-copy">
                                        <strong>Ward NOC</strong>
                                        <small>
                                          {m.noc?.status === 'APPROVED'
                                            ? 'NOC accepted'
                                            : m.noc
                                              ? 'Ready to inspect'
                                              : 'Awaiting upload'}
                                        </small>
                                      </div>
                                    </div>

                                    <div
                                      className={`mbr-pipe-line ${m.noc ? 'is-done' : ''}`}
                                      aria-hidden="true"
                                    />

                                    <div
                                      className={`mbr-pipe-step ${m.noc ? 'is-active' : 'is-locked'}`}
                                    >
                                      <span className="mbr-pipe-badge" aria-hidden="true">
                                        3
                                      </span>
                                      <div className="mbr-pipe-copy">
                                        <strong>Approval</strong>
                                        <small>
                                          {m.noc ? 'Ready to approve' : 'Unlocks with NOC'}
                                        </small>
                                      </div>
                                    </div>
                                  </div>
                                )}

                                {/* Card 1: Application & Preferences */}
                                <section className="drawer-section mbr-section-card">
                                  <div className="mbr-card-head">
                                    <div className="mbr-card-title">
                                      <span className="mbr-card-icon is-indigo" aria-hidden="true">
                                        <Icon name="requests" size={16} />
                                      </span>
                                      <div>
                                        <h3>Application &amp; Preferences</h3>
                                        <p>Requested role, availability, and community intent</p>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="mbr-facts-grid">
                                    <div className="mbr-spec-card">
                                      <span className="mbr-spec-icon is-blue" aria-hidden="true">
                                        <Icon name="users" size={16} />
                                      </span>
                                      <div className="mbr-spec-copy">
                                        <span>Requested role</span>
                                        <strong>
                                          {m.requestedRole
                                            ? label(m.requestedRole)
                                            : 'Volunteer (default)'}
                                        </strong>
                                        <small>Initial chapter membership</small>
                                      </div>
                                    </div>

                                    <div className="mbr-spec-card">
                                      <span className="mbr-spec-icon is-emerald" aria-hidden="true">
                                        <Icon name="lightning" size={16} />
                                      </span>
                                      <div className="mbr-spec-copy">
                                        <span>Participation</span>
                                        <strong>
                                          {m.applicationDetails?.participationIntent === 'BOTH'
                                            ? 'Give & receive help'
                                            : m.applicationDetails?.participationIntent === 'HELP'
                                              ? 'Request help'
                                              : m.applicationDetails?.participationIntent ===
                                                  'VOLUNTEER'
                                                ? 'Give time (Volunteer)'
                                                : 'Standard member'}
                                        </strong>
                                        <small>
                                          {m.applicationDetails?.helpFor
                                            ? m.applicationDetails.helpFor === 'CAREGIVER'
                                              ? 'For someone they care for'
                                              : 'For the applicant'
                                            : 'Time-bank exchange'}
                                        </small>
                                      </div>
                                    </div>

                                    {m.applicationDetails?.volunteer && (
                                      <>
                                        <div className="mbr-spec-card">
                                          <span
                                            className="mbr-spec-icon is-purple"
                                            aria-hidden="true"
                                          >
                                            <Icon name="mapPin" size={16} />
                                          </span>
                                          <div className="mbr-spec-copy">
                                            <span>Travel radius</span>
                                            <strong>
                                              Up to{' '}
                                              {m.applicationDetails.volunteer.maxTravelRadiusKm} km
                                            </strong>
                                            <small>
                                              {m.applicationDetails.volunteer.availableAtShortNotice
                                                ? 'Available at short notice'
                                                : 'Scheduled visits'}
                                            </small>
                                          </div>
                                        </div>

                                        <div className="mbr-spec-card">
                                          <span
                                            className="mbr-spec-icon is-amber"
                                            aria-hidden="true"
                                          >
                                            <Icon name="calendar" size={16} />
                                          </span>
                                          <div className="mbr-spec-copy">
                                            <span>Usual schedule</span>
                                            <strong>
                                              {listed(m.applicationDetails.volunteer.usualDays)}
                                            </strong>
                                            <small>
                                              {listed(m.applicationDetails.volunteer.usualTimes)}
                                            </small>
                                          </div>
                                        </div>
                                      </>
                                    )}
                                  </div>

                                  {m.applicationDetails?.volunteer &&
                                    m.applicationDetails.volunteer.skillCodes.length > 0 && (
                                      <div className="mbr-drawer-subblock">
                                        <span className="mbr-subblock-label">
                                          Notes / interests
                                        </span>
                                        <div className="mbr-roles-wrap">
                                          {m.applicationDetails.volunteer.skillCodes.map((code) => (
                                            <span key={code} className="sc-spec-chip is-skill">
                                              {label(code)}
                                            </span>
                                          ))}
                                        </div>
                                      </div>
                                    )}

                                  {m.applicationNotes && (
                                    <div className="mbr-note-box">
                                      <span className="mbr-note-icon" aria-hidden="true">
                                        <Icon name="complaints" size={15} />
                                      </span>
                                      <div>
                                        <span>Applicant&apos;s note</span>
                                        <p>{m.applicationNotes}</p>
                                      </div>
                                    </div>
                                  )}

                                  {m.rejectionReason && (
                                    <div className="mbr-rejection-callout">
                                      <strong>Rejection reason:</strong> {m.rejectionReason}
                                    </div>
                                  )}
                                </section>

                                {/* Supporting Documents (only shown when extra files are attached) */}
                                {extraDocs.length > 0 && (
                                  <section className="drawer-section mbr-section-card">
                                    <div className="mbr-card-head">
                                      <div className="mbr-card-title">
                                        <span
                                          className="mbr-card-icon is-emerald"
                                          aria-hidden="true"
                                        >
                                          <Icon name="audit" size={16} />
                                        </span>
                                        <div>
                                          <h3>Supporting Documents</h3>
                                          <p>Additional files attached to this application</p>
                                        </div>
                                      </div>
                                      <span className="sc-code-tag">{extraDocs.length}</span>
                                    </div>

                                    <div className="mbr-checklist">
                                      {extraDocs.map((document) => (
                                        <div className="mbr-check-row" key={document.id}>
                                          <span
                                            className="mbr-check-dot is-pending"
                                            aria-hidden="true"
                                          >
                                            <Icon name="audit" size={14} />
                                          </span>
                                          <div className="mbr-check-copy">
                                            <div className="mbr-doc-title">
                                              <strong>{label(document.documentType)}</strong>
                                              <Badge value={document.reviewStatus} />
                                            </div>
                                            <span className="mono">{document.storageKey}</span>
                                          </div>
                                          <button
                                            type="button"
                                            className="btn btn-sm btn-secondary"
                                            onClick={() =>
                                              openAction({
                                                title: 'Review document',
                                                fields: [
                                                  {
                                                    key: 'status',
                                                    label: 'Review decision',
                                                    options: ['APPROVED', 'REJECTED'],
                                                  },
                                                  {
                                                    key: 'notes',
                                                    label: 'Review notes',
                                                    optional: true,
                                                  },
                                                ],
                                                submit: (values) =>
                                                  backend(
                                                    `/organizations/${m.organizationId}/memberships/documents/${document.id}/review`,
                                                    'PATCH',
                                                    values,
                                                  ),
                                              })
                                            }
                                          >
                                            Review
                                          </button>
                                        </div>
                                      ))}
                                    </div>
                                  </section>
                                )}
                                </div>
                                <div className="pw-modal-col">
                                  {/* Right Column: Ward & NOC Verification */}
                                  <WardNocSection
                                    organizationId={m.organizationId}
                                    ward={m.ward}
                                    noc={m.noc}
                                    canReview={
                                      m.userId !== profile?.id &&
                                      ['APPLIED', 'PENDING_REVIEW', 'REJECTED', 'APPROVED'].includes(
                                        m.status,
                                      )
                                    }
                                    openAction={openAction}
                                    onExpired={expired}
                                  />
                                </div>
                              </div>
                            ) : drawerTab === 'skills' ? (
                              <MemberSkillsDrawerPanel
                                organizationId={m.organizationId}
                                membershipId={m.id}
                                isSelf={m.userId === profile?.id}
                                revision={revision}
                                onChanged={() => setRevision((value) => value + 1)}
                                onExpired={expired}
                              />
                            ) : (
                              <div className="pw-modal-grid">
                                {/* Tab 2, Card 1: Organization Roles */}
                                <section className="drawer-section mbr-section-card">
                                  <div className="mbr-card-head">
                                    <div className="mbr-card-title">
                                      <span className="mbr-card-icon is-blue" aria-hidden="true">
                                        <Icon name="crown" size={16} />
                                      </span>
                                      <div>
                                        <h3>Organization Roles</h3>
                                        <p>Chapter permissions and administrative grants</p>
                                      </div>
                                    </div>
                                    {canManageRoles && m.status === 'APPROVED' && (
                                      <button
                                        type="button"
                                        className="btn btn-sm btn-primary"
                                        onClick={() =>
                                          openAction({
                                            title: 'Grant organization role',
                                            fields: [
                                              {
                                                key: 'role',
                                                label: 'Role',
                                                options: initialRoles,
                                              },
                                            ],
                                            submit: (values) =>
                                              backend(`${membershipBase}/roles`, 'POST', values),
                                          })
                                        }
                                      >
                                        <Icon name="plus" size={14} /> Grant role
                                      </button>
                                    )}
                                  </div>

                                  {activeRoles.length === 0 && pendingRoles.length === 0 && (
                                    <div className="mbr-check-row">
                                      <span className="mbr-check-dot is-empty" aria-hidden="true">
                                        <Icon name="users" size={14} />
                                      </span>
                                      <div className="mbr-check-copy">
                                        <strong>No active roles assigned yet</strong>
                                        <span>
                                          {m.status === 'APPROVED'
                                            ? 'Use "Grant role" above to assign Volunteer, Coordinator, or Municipality Admin access.'
                                            : 'Initial role is automatically granted as soon as this membership is approved.'}
                                        </span>
                                      </div>
                                    </div>
                                  )}

                                  {activeRoles.map((grant) => (
                                    <div
                                      className="document-row membership-role-row"
                                      key={grant.id}
                                    >
                                      <span className="sc-spec-chip is-skill">
                                        {label(grant.role)}
                                      </span>
                                      {canManageRoles &&
                                        grant.role !== 'SUPER_ADMIN' &&
                                        (isGlobal || grant.role !== 'MUNICIPALITY_ADMIN') && (
                                          <button
                                            type="button"
                                            className="btn btn-sm btn-secondary sc-deactivate-btn"
                                            onClick={() =>
                                              openAction({
                                                title: `Revoke ${label(grant.role)} role`,
                                                description: grant.role === 'MERCHANT'
                                                  ? 'Confirm removal of merchant access for this municipality. The shop and offers will be hidden from members. Existing records are kept, and pending claims can no longer be approved by this merchant.'
                                                  : 'Confirm removal of this role from the member.',
                                                submitLabel: grant.role === 'MERCHANT' ? 'Revoke merchant access' : 'Revoke role',
                                                ...(grant.role === 'MERCHANT' && {
                                                  confirmation: 'Revoke this member’s merchant access? Pending claims stay open until they expire or the member cancels them.',
                                                }),
                                                fields: [
                                                  { key: 'reason', label: 'Revocation reason' },
                                                ],
                                                submit: (values) =>
                                                  backend(
                                                    `${membershipBase}/roles/${grant.id}`,
                                                    'DELETE',
                                                    values,
                                                  ),
                                              })
                                            }
                                          >
                                            Revoke
                                          </button>
                                        )}
                                    </div>
                                  ))}

                                  {pendingRoles.map((grant) => (
                                    <div
                                      className="document-row membership-role-row pending-role-row"
                                      key={grant.id}
                                    >
                                      <div className="membership-pending-role-copy">
                                        <span className="sc-spec-chip is-warn">
                                          {label(grant.role)}
                                        </span>
                                        <span className="membership-role-pending-note">
                                          Waiting for approval by another Super Admin
                                        </span>
                                      </div>
                                      {isGlobal && (
                                        <div className="membership-role-actions">
                                          <button
                                            type="button"
                                            className="btn btn-sm btn-primary"
                                            onClick={() =>
                                              openAction({
                                                title: 'Approve Super Admin',
                                                submitLabel: 'Approve',
                                                description:
                                                  'This person gets full platform access. Only a Super Admin other than the one who asked can approve.',
                                                fields: [],
                                                submit: () =>
                                                  backend(
                                                    `/admin/organizations/${m.organizationId}/roles/${grant.id}/approve`,
                                                    'POST',
                                                    {},
                                                  ),
                                              })
                                            }
                                          >
                                            Approve
                                          </button>
                                          <button
                                            type="button"
                                            className="btn btn-sm btn-secondary sc-deactivate-btn"
                                            onClick={() =>
                                              openAction({
                                                title: 'Cancel Super Admin request',
                                                submitLabel: 'Cancel request',
                                                fields: [{ key: 'reason', label: 'Reason' }],
                                                submit: (values) =>
                                                  backend(
                                                    `/admin/organizations/${m.organizationId}/roles/${grant.id}`,
                                                    'DELETE',
                                                    values,
                                                  ),
                                              })
                                            }
                                          >
                                            Cancel
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </section>

                                {/* Tab 2, Card 2: Account & Staff Sign-In */}
                                <section className="drawer-section mbr-section-card">
                                  <div className="mbr-card-head">
                                    <div className="mbr-card-title">
                                      <span className="mbr-card-icon is-indigo" aria-hidden="true">
                                        <Icon name="phoneRecovery" size={16} />
                                      </span>
                                      <div>
                                        <h3>Account &amp; Staff Security</h3>
                                        <p>System identifier and admin panel verification email</p>
                                      </div>
                                    </div>
                                    {isGlobal && (
                                      <button
                                        type="button"
                                        className="btn btn-sm btn-secondary"
                                        onClick={() =>
                                          openAction({
                                            title: 'Set staff sign-in email',
                                            fields: [
                                              {
                                                key: 'email',
                                                label: 'Email (leave empty to remove)',
                                                type: 'email',
                                                optional: true,
                                                maxLength: 254,
                                              },
                                            ],
                                            submit: (values) =>
                                              backend(`/admin/users/${m.userId}/email`, 'PUT', {
                                                email: values['email'] || null,
                                              }),
                                          })
                                        }
                                      >
                                        Set staff email
                                      </button>
                                    )}
                                  </div>

                                  <div className="mbr-account-meta">
                                    <span>Account UUID</span>
                                    <code className="sc-code-tag">{m.userId}</code>
                                  </div>
                                  {isGlobal && (
                                    <p className="help-text" style={{ marginTop: '10px' }}>
                                      Coordinators and admins receive a one-time verification code at their staff email each time they sign into this panel.
                                    </p>
                                  )}
                                </section>
                              </div>
                            )}
                          </div>

                          <div className="pw-modal-footer">
                            {isPendingApp ? (
                              <>
                                <button
                                  type="button"
                                  className="btn mbr-reject-btn"
                                  onClick={() =>
                                    openAction({
                                      title: 'Reject membership',
                                      submitLabel: 'Reject application',
                                      fields: [{ key: 'reason', label: 'Rejection reason' }],
                                      submit: (values) =>
                                        backend(`${membershipBase}/reject`, 'POST', values),
                                    })
                                  }
                                >
                                  Reject
                                </button>

                                <span className="mbr-footer-hint">
                                  <Icon name={m.noc ? 'check' : 'clock'} size={14} />
                                  {m.noc
                                    ? `Ready · Approves as ${label(m.requestedRole && initialRoles.includes(m.requestedRole) ? m.requestedRole : 'VOLUNTEER')}`
                                    : 'Awaiting Ward NOC upload'}
                                </span>

                                <button
                                  type="button"
                                  className="btn mbr-approve-btn"
                                  disabled={!m.noc}
                                  onClick={() => {
                                    const requested = m.requestedRole;
                                    const initialRole =
                                      requested && initialRoles.includes(requested)
                                        ? requested
                                        : 'VOLUNTEER';
                                    openAction({
                                      title: 'Approve membership',
                                      submitLabel: 'Approve',
                                      description: `Approve as ${label(initialRole)}. This also accepts their ward NOC.`,
                                      fields: [],
                                      submit: () =>
                                        backend(`${membershipBase}/approve`, 'POST', { initialRole }),
                                      successMessage: () => 'Membership approved.',
                                    });
                                  }}
                                >
                                  <Icon name="check" size={15} />
                                  Approve membership
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                style={{ marginLeft: 'auto' }}
                                onClick={() => setDetail(null)}
                              >
                                Close
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })(),
                  document.body,
                )}
            </div>
          )}
          {tab === 'restrictions' && (
            <RestrictionCases
              key={tenant}
              organizationId={tenant === 'GLOBAL' ? null : tenant}
              isGlobal={isGlobal}
              canDecide={canManageRoles}
              revision={revision}
              pending={pending}
              openAction={openAction}
              onExpired={expired}
            />
          )}
          {tab === 'closures' && (
            <Closures
              key={tenant}
              organizationId={tenant === 'GLOBAL' ? null : tenant}
              isGlobal={isGlobal}
              canDecide={canManageRoles}
              revision={revision}
              pending={pending}
              openAction={openAction}
              onExpired={expired}
            />
          )}
          {tab === 'phone-recoveries' && (
            <PhoneRecoveries
              key={tenant}
              organizationId={tenant === 'GLOBAL' ? null : tenant}
              isGlobal={isGlobal}
              canDecide={canManageRoles}
              revision={revision}
              pending={pending}
              openAction={openAction}
              onExpired={expired}
            />
          )}
          {tab === 'reports' && canManageRoles && (
            <Reports
              key={tenant}
              organizationId={tenant === 'GLOBAL' ? null : tenant}
              revision={revision}
              pending={pending}
              openAction={openAction}
              onExpired={expired}
            />
          )}
          {tab === 'audit' && (
            <>
              <div className="coordinator-kpi-row">
                {[
                  {
                    name: 'Total Audit Events',
                    val: view.total.toLocaleString('en-IN'),
                    icon: 'audit' as IconName,
                    color: 'var(--admin-link, #2f63e6)',
                    glow: 'rgba(47, 99, 230, 0.10)',
                    tone: 'blue',
                    pill: 'Recorded in ledger',
                  },
                  {
                    name: 'Current Page',
                    val: view.events.length.toLocaleString('en-IN'),
                    icon: 'check' as IconName,
                    color: 'var(--admin-success, #16a34a)',
                    glow: 'rgba(22, 163, 74, 0.10)',
                    tone: 'emerald',
                    pill: view.total > 0 ? `Offset ${offset + 1}` : 'No records',
                  },
                  {
                    name: 'Scope',
                    val: selectedOrg ? selectedOrg.code : 'GLOBAL',
                    icon: (selectedOrg ? 'organizations' : 'globe') as IconName,
                    color: '#7c3aed',
                    glow: 'rgba(124, 58, 237, 0.10)',
                    tone: 'purple',
                    pill: selectedOrg?.name ?? 'All municipalities',
                  },
                  {
                    name: 'Active Filter',
                    val: eventType ? 1 : 0,
                    icon: 'search' as IconName,
                    color: '#d97706',
                    glow: 'rgba(217, 119, 6, 0.10)',
                    tone: 'amber',
                    pill: eventType || 'Showing all event types',
                  },
                ].map((kpi) => (
                  <div
                    className={`modern-kpi-card kpi-tone-${kpi.tone}`}
                    key={kpi.name}
                    style={{ '--kpi-color': kpi.color, '--kpi-glow': kpi.glow } as React.CSSProperties}
                  >
                    <div className="kpi-card-header">
                      <span className="kpi-card-label">{kpi.name}</span>
                      <div className="kpi-card-icon" aria-hidden="true">
                        <Icon name={kpi.icon} size={18} />
                      </div>
                    </div>
                    <div className="kpi-card-body">
                      <strong className="kpi-card-value">{kpi.val}</strong>
                    </div>
                    <div className="kpi-card-footer">
                      <span className="kpi-card-pill">
                        <span className="kpi-pill-dot" aria-hidden="true" />
                        {kpi.pill}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="coordinator-filter-toolbar">
                <div className="filter-left">
                  <div className="filter-group">
                    <label className="filter-label" htmlFor="audit-event-filter">Event type</label>
                    <input
                      id="audit-event-filter"
                      className="form-input"
                      value={eventType}
                      placeholder="e.g. MEMBERSHIP_APPROVED"
                      disabled={pending}
                      style={{ minWidth: '240px' }}
                      onChange={(event) => {
                        setEventType(event.target.value.trim().toUpperCase());
                        setOffset(0);
                      }}
                    />
                  </div>
                  <div className="audit-filter-chips" role="group" aria-label="Quick event filters">
                    {[
                      { label: 'All', value: '' },
                      { label: 'Membership', value: 'MEMBERSHIP_APPROVED' },
                      { label: 'Requests', value: 'SERVICE_REQUEST_CREATED' },
                      { label: 'Organizations', value: 'ORGANIZATION_CREATED' },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        className="audit-chip"
                        aria-pressed={eventType === preset.value}
                        disabled={pending}
                        onClick={() => {
                          setEventType(preset.value);
                          setOffset(0);
                        }}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="filter-right">
                  <span className="record-count">
                    {tenant === 'GLOBAL'
                      ? `${view.total.toLocaleString('en-IN')} platform events`
                      : `${view.total.toLocaleString('en-IN')} events in ${selectedOrg?.name ?? 'organization'}`}
                  </span>
                </div>
              </div>

              <div className="table-container glass-panel">
                <table className="custom-table audit-table">
                  <thead>
                    <tr>
                      <th style={{ width: '28%' }}>Event</th>
                      <th style={{ width: '16%' }}>Actor</th>
                      <th style={{ width: '22%' }}>Organization</th>
                      <th style={{ width: '18%' }}>Timestamp</th>
                      <th style={{ width: '16%' }}>Payload</th>
                    </tr>
                  </thead>
                  <tbody>
                    {view.events.map((event) => {
                      const icon = activityIcon(event.eventType);
                      const when = new Date(event.createdAt);
                      const orgName =
                        organizations.find((organization) => organization.id === event.organizationId)?.name ??
                        event.organizationId ??
                        'Platform-wide';
                      return (
                        <tr key={event.id}>
                          <td>
                            <div className="audit-event-cell" data-accent={icon}>
                              <span className="audit-event-icon" aria-hidden="true">
                                <Icon name={icon} size={16} />
                              </span>
                              <span className="audit-event-copy">
                                <strong>{label(event.eventType)}</strong>
                                <small className="mono">{event.eventType}</small>
                              </span>
                            </div>
                          </td>
                          <td>
                            <span className="audit-actor-chip mono">
                              {event.actorId ? `#${event.actorId.slice(0, 8)}` : 'System'}
                            </span>
                          </td>
                          <td>
                            <span className="audit-org-label">{orgName}</span>
                          </td>
                          <td>
                            <div className="audit-time-cell">
                              <strong>{when.toLocaleDateString('en-IN', { dateStyle: 'medium' })}</strong>
                              <small>{when.toLocaleTimeString('en-IN', { timeStyle: 'short' })}</small>
                            </div>
                          </td>
                          <td>
                            <details className="audit-payload">
                              <summary>Inspect JSON</summary>
                              <pre>{JSON.stringify(event.payload, null, 2)}</pre>
                            </details>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {!loading && !error && view.total === 0 && (
                  <p className="empty-state">No events match this scope and filter.</p>
                )}
              </div>
            </>
          )}
          {(tab === 'audit' || (tab === 'memberships' && tenant !== 'GLOBAL')) &&
            view.total > 0 && (
              <div className="pagination">
                <span>
                  Showing {offset + 1}–{Math.min(offset + 20, view.total)} of {view.total}
                </span>
                <div className="action-row">
                  <button
                    className="btn btn-sm btn-secondary"
                    disabled={loading || pending || offset === 0}
                    onClick={() => setOffset((value) => Math.max(0, value - 20))}
                  >
                    <Icon name="chevronLeft" />
                    Previous
                  </button>
                  <button
                    className="btn btn-sm btn-secondary"
                    disabled={loading || pending || offset + 20 >= view.total}
                    onClick={() => setOffset((value) => value + 20)}
                  >
                    Next
                    <Icon name="chevronRight" />
                  </button>
                </div>
              </div>
            )}
        </main>
      </div>
      {!isMerchantOnly && (
        <>
          <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
            {(
              [
                { id: 'home', label: 'Home' },
                { id: 'people', label: 'People' },
                { id: 'requests', label: 'Requests' },
                { id: 'catalogue', label: 'Catalogue' },
              ] as const
            ).map((entry) => {
              const ws = visibleWorkspaces.find((w) => w.id === entry.id);
              if (!ws) return null;
              const isActive = activeWorkspace?.id === ws.id;
              return (
                <button
                  key={ws.id}
                  type="button"
                  className={`mobile-bottom-btn ${isActive ? 'active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  disabled={pending}
                  onClick={() => {
                    setMobileMoreOpen(false);
                    selectWorkspace(ws.id);
                  }}
                >
                  <span className="mobile-bottom-icon">
                    <Icon name={ws.icon} size={20} />
                    {ws.badgeCount > 0 && <span className="mobile-bottom-dot" aria-hidden="true" />}
                  </span>
                  <span>{entry.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              className={`mobile-bottom-btn ${
                ['community', 'credits', 'safety', 'system'].includes(activeWorkspace?.id ?? '')
                  ? 'active'
                  : ''
              }`}
              aria-expanded={mobileMoreOpen}
              onClick={() => setMobileMoreOpen(true)}
            >
              <span className="mobile-bottom-icon">
                <Icon name="moreHorizontal" size={20} />
                {visibleWorkspaces
                  .filter((w) => ['community', 'credits', 'safety', 'system'].includes(w.id))
                  .reduce((sum, w) => sum + w.badgeCount, 0) > 0 && (
                  <span className="mobile-bottom-dot" aria-hidden="true" />
                )}
              </span>
              <span>More</span>
            </button>
          </nav>

          {mobileMoreOpen && (
            <div
              className="mobile-more-backdrop"
              role="dialog"
              aria-modal="true"
              aria-label="More workspaces"
              onClick={(event) => {
                if (event.target === event.currentTarget) setMobileMoreOpen(false);
              }}
            >
              <div className="mobile-more-sheet">
                <div className="mobile-more-head">
                  <strong>More workspaces</strong>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label="Close"
                    onClick={() => setMobileMoreOpen(false)}
                  >
                    <Icon name="close" size={16} />
                  </button>
                </div>
                <div className="mobile-more-list">
                  {visibleWorkspaces
                    .filter((w) => !['home', 'people', 'requests', 'catalogue'].includes(w.id))
                    .map((ws) => (
                      <button
                        key={ws.id}
                        type="button"
                        className={`mobile-more-item ${activeWorkspace?.id === ws.id ? 'active' : ''}`}
                        onClick={() => {
                          setMobileMoreOpen(false);
                          selectWorkspace(ws.id);
                        }}
                      >
                        <Icon name={ws.icon} size={18} />
                        <span>{ws.displayLabel}</span>
                        {ws.badgeCount > 0 && (
                          <span className="nav-alert-count">{ws.badgeCount}</span>
                        )}
                      </button>
                    ))}
                  <button
                    type="button"
                    className="mobile-more-item mobile-more-signout"
                    disabled={pending}
                    onClick={() => {
                      setMobileMoreOpen(false);
                      void signOut();
                    }}
                  >
                    <Icon name="logout" size={18} />
                    <span>Sign out ({profileRole})</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
      {action && (
        <ActionDialog
          action={action}
          onClose={() => setAction(null)}
          onExpired={expired}
          setPending={setPending}
          onSaved={(result) => {
            setAction(null);
            setDetail(null);
            setNotice(action.successMessage?.(result) ?? 'Saved on the server.');
            setRevision((value) => value + 1);
          }}
        />
      )}
      {notificationsOpen && typeof document !== 'undefined' &&
        createPortal(
          <>
            <div
              className="drawer-backdrop notification-drawer-backdrop"
              onClick={() => setNotificationsOpen(false)}
            />
            <aside
              className="drawer notification-drawer"
              data-admin-theme={theme ?? 'light'}
              role="dialog"
              aria-modal="true"
              aria-labelledby="notification-drawer-title"
              onKeyDown={(event) => {
                if (event.key === 'Escape') setNotificationsOpen(false);
              }}
            >
              <div className="drawer-header notification-drawer-header">
                <div>
                  <span className="membership-review-kicker">ADMIN WORKSPACE</span>
                  <h2 id="notification-drawer-title">Notifications</h2>
                  <p>Recent updates for your account</p>
                </div>
                <button
                  className="icon-button"
                  type="button"
                  aria-label="Close notifications"
                  title="Close"
                  autoFocus
                  onClick={() => setNotificationsOpen(false)}
                >
                  <Icon name="close" />
                </button>
              </div>
              <div className="drawer-body notification-drawer-body" aria-busy={notificationsLoading}>
                {notificationsLoading && (
                  <AdminLoading>Loading notifications…</AdminLoading>
                )}
                {notificationsError && (
                  <div className="notification-drawer-error">
                    <p className="error-message" role="alert">{notificationsError}</p>
                    <button
                      className="btn btn-secondary"
                      type="button"
                      disabled={notificationsLoading}
                      onClick={() => setNotificationsRevision((value) => value + 1)}
                    >
                      Try again
                    </button>
                  </div>
                )}
                {!notificationsLoading && !notificationsError && notifications.length === 0 && (
                  <div className="notification-empty-state">
                    <span><Icon name="bell" size={20} /></span>
                    <h3>You’re all caught up</h3>
                    <p>New updates for your account will appear here.</p>
                  </div>
                )}
                {!notificationsError && notifications.map((notification) => {
                  const organizationName = organizations.find(
                    (organization) => organization.id === notification.data?.organizationId,
                  )?.name;
                  return (
                    <article className="notification-item" key={notification.id}>
                      <span className="notification-item-icon" aria-hidden="true">
                        <Icon name="bell" size={16} />
                      </span>
                      <div className="notification-item-copy">
                        <div className="notification-item-heading">
                          <h3>{notification.title}</h3>
                          <time dateTime={notification.createdAt}>
                            {new Date(notification.createdAt).toLocaleString('en-IN', {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })}
                          </time>
                        </div>
                        <p>{notification.body}</p>
                        {notification.type === 'SHOP_REWARD_CLAIM' && approved(profile!).some(m =>
                          m.organizationId === notification.data.organizationId && m.roles.includes('MERCHANT')) && (
                          <button className="btn btn-secondary btn-sm" onClick={() => {
                            const org = notification.data.organizationId;
                            if (!org) return;
                            setNotificationsOpen(false);
                            signedIn(profile!, 'merchant', org);
                            setPortalNotice({ org, nonce: Date.now() });
                          }}>View shop claims</button>
                        )}
                        {organizationName && <span className="notification-item-scope">{organizationName}</span>}
                      </div>
                    </article>
                  );
                })}
                {!notificationsLoading && notifications.length > 0 && (
                  <p className="notification-retention-note">Showing your latest notifications from the past 30 days.</p>
                )}
              </div>
            </aside>
          </>,
          document.body,
        )}
    </div>
  );
}
