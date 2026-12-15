'use client';
import { InstantHelpReviews } from '@/components/requests/instant-help-reviews';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import type { Action, Audit, Metrics, Organization, View } from '@/lib/admin-types';
import { emptyView as empty } from '@/lib/admin-types';
import {
  approved,
  coordinatorMembership,
  formatPhone,
  globalAdmin,
  OPERATIONS,
  STAFF,
  staffMemberships,
} from '@/lib/admin-roles';
import { CommunityAnnouncements } from '@/components/community/community-announcements';
import { NeedsAttention, type AttentionDestination } from '@/components/home/needs-attention';
import { OverviewSection } from '@/components/home/overview';
import { WelcomeSlidesManager } from '@/components/system/welcome-slides';
import { SafetyAlerts, useOpenSafetyAlerts } from '@/components/safety/safety-alerts';
import { Complaints, useOpenComplaints } from '@/components/safety/complaints';
import { RestrictionCases, useWaitingRestrictions } from '@/components/safety/restriction-cases';
import { Closures, useWaitingClosures } from '@/components/safety/closures';
import { Loyalty } from '@/components/community/loyalty';
import { PhoneRecoveries, useWaitingRecoveries } from '@/components/people/phone-recoveries';
import { usePendingSkillReviews } from '@/components/people/service-operations';
import {
  MembershipsSection,
  type MembershipDocument as Document,
  type MembershipRecord as Membership,
} from '@/components/people/memberships';
import { NOC_STATUS, type Ward } from '@/components/people/wards';
import { WardsZonesExplorer } from '@/components/people/wards-zones-explorer';
import { AdminLoading, AdminSessionLoading } from '@/components/layout/admin-loading';
import { AdminLoginAlert, AdminLoginButton, AdminSignInLayout } from '@/components/layout/admin-sign-in-layout';
import { SignIn, StaffCodeStep, needsStaffCode, type Profile } from '@/components/layout/sign-in';
import { useAdminTheme } from '@/components/layout/admin-toolbar';
import { AuditTrailSection } from '@/components/system/audit-trail';
import { OrganizationsSection } from '@/components/system/organizations';
import { AdminSidebar } from '@/components/layout/admin-sidebar';
import { AdminTopBar, WorkspaceSubnav } from '@/components/layout/admin-topbar';
import { MobileBottomNav } from '@/components/layout/mobile-bottom-nav';
import { NotificationsDrawer, type AdminNotification } from '@/components/layout/notifications-drawer';
import { ActionDialog } from '@/components/shared/action-dialog';
import { MunicipalityPicker } from '@/components/shared/municipality-picker';
import { Icon } from '@/components/shared/icons';
import { activityIcon, GLOBAL_PICKER_COPY, label, PAGES } from '@/lib/admin-labels';
import { api, ApiError, backend } from '@/lib/api';
import {
  WORKSPACES,
  workspaceForTab,
  type AdminTabId,
  type WorkspaceId,
} from '@/lib/admin-workspaces';

const Reports = dynamic(() => import('@/components/credits/reports').then((module) => module.Reports), {
  loading: () => <AdminLoading>Loading section…</AdminLoading>,
});
const CoordinatorRequests = dynamic(() => import('@/components/requests/coordinator-requests').then((module) => module.CoordinatorRequests), {
  loading: () => <AdminLoading>Loading section…</AdminLoading>,
});
const ServiceCatalogue = dynamic(() => import('@/components/catalogue/service-catalogue').then((module) => module.ServiceCatalogue), {
  loading: () => <AdminLoading>Loading section…</AdminLoading>,
});
const ServiceOperations = dynamic(() => import('@/components/people/service-operations').then((module) => module.ServiceOperations), {
  loading: () => <AdminLoading>Loading section…</AdminLoading>,
});
const TimeCredits = dynamic(() => import('@/components/credits/time-credits').then((module) => module.TimeCredits), {
  loading: () => <AdminLoading>Loading section…</AdminLoading>,
});

type Tab = AdminTabId;
export default function AdminDashboard(): React.JSX.Element {
  // Session, portal & scope
  const [profile, setProfile] = useState<Profile | null>(null);
  const [booting, setBooting] = useState(true);
  const [portal, setPortal] = useState<'admin' | 'merchant' | null>(null);
  const [portalNotice, setPortalNotice] = useState<{ org: string; nonce: number } | null>(null);
  const [tenant, setTenant] = useState('GLOBAL');
  const [organizations, setOrganizations] = useState<Organization[]>([]);

  // Navigation & shell UI
  const [tab, setTab] = useState<Tab>('overview');
  const [attentionCase, setAttentionCase] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarHoverExpanded, setSidebarHoverExpanded] = useState(false);
  const sidebarVisuallyCollapsed = sidebarCollapsed && !sidebarHoverExpanded;
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [expandedWorkspaces, setExpandedWorkspaces] = useState<Partial<Record<WorkspaceId, boolean>>>({});
  const mobileMenu = useRef<HTMLButtonElement>(null);
  const lastTabByWorkspace = useRef<Partial<Record<WorkspaceId, Tab>>>({});
  const [theme, setTheme] = useAdminTheme();

  // Notifications drawer
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsError, setNotificationsError] = useState('');
  const [notificationsRevision, setNotificationsRevision] = useState(0);
  const notificationsTrigger = useRef<HTMLButtonElement>(null);

  // Dashboard data & table filters
  const [wardCounts, setWardCounts] = useState<Record<string, number | null>>({});
  const [view, setView] = useState<View>(empty);
  const [offset, setOffset] = useState(0);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [searchText, setSearchText] = useState('');
  const [eventType, setEventType] = useState('');
  const [revision, setRevision] = useState(0);
  const [managed, setManaged] = useState<string | null>(null);
  const [wardsFor, setWardsFor] = useState<{ id: string; name: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [badgesReady, setBadgesReady] = useState(false);
  const [activityError, setActivityError] = useState('');
  const [activityScope, setActivityScope] = useState<string | null>(null);
  const epoch = useRef(0);
  const membershipReview = useRef<AbortController | null>(null);
  const viewCache = useRef<Map<string, View>>(new Map());

  // Modals & review drawer
  const [action, setAction] = useState<Action | null>(null);
  const [detail, setDetail] = useState<{ membership: Membership; documents: Document[] } | null>(null);

  // Derived role & scope permissions
  const isGlobal = profile ? portal !== 'merchant' && globalAdmin(profile) : false;
  const dualPortal = Boolean(profile &&
    approved(profile).some((member) => member.roles.includes('MERCHANT')) &&
    approved(profile).some((member) => member.roles.some((role) => (STAFF as readonly string[]).includes(role))));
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
  const isStaffScope = portal !== 'merchant' && (isGlobal || localRoles.some((role) => (STAFF as readonly string[]).includes(role)));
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

  function renderTabContent(activeProfile: Profile): React.ReactNode {
    const globalPicker = tenant === 'GLOBAL' ? GLOBAL_PICKER_COPY[tab] : undefined;
    if (globalPicker) {
      return (
        <MunicipalityPicker
          {...globalPicker}
          organizations={organizations}
          onSelect={changeScope}
        />
      );
    }

    switch (tab) {
      case 'overview':
        return isGlobal ? (
          <OverviewSection
            metrics={view.metrics}
            memberships={view.memberships}
            events={view.events}
            organizations={organizations}
            selectedOrgName={selectedOrg?.name}
            tenant={tenant}
            pending={pending}
            loading={loading}
            directoryLoading={directoryLoading}
            error={error}
            directoryError={directoryError}
            activityError={activityError}
            activityScope={activityScope}
            nextApproval={nextApproval}
            activityIcon={activityIcon}
            eventLabel={label}
            onChangeTab={changeTab}
            onSelectTenant={setTenant}
            onFilterStatus={setStatus}
            onReviewMember={(member) => {
              void review(member);
            }}
            onRefresh={refreshDashboard}
          />
        ) : null;
      case 'attention':
        return (
          <NeedsAttention
            key={tenant}
            organizationId={tenant}
            revision={revision}
            onOpen={openAttentionCase}
            onExpired={expired}
          />
        );
      case 'instant-help':
        return (
          <InstantHelpReviews
            key={`${tenant}:${attentionCase}`}
            organizationId={tenant}
            initialCaseId={attentionCase}
            dashboardRevision={revision}
            onExpired={expired}
          />
        );
      case 'requests':
        return (
          <CoordinatorRequests
            key={`${tenant}:${attentionCase}`}
            organizationId={tenant}
            viewerId={activeProfile.id}
            initialCaseId={attentionCase}
            revision={revision}
            pending={pending}
            openAction={openAction}
            onExpired={expired}
          />
        );
      case 'community':
        return <CommunityAnnouncements key={tenant} organizationId={tenant} revision={revision} />;
      case 'loyalty':
        return (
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
        );
      case 'safety':
        return (
          <SafetyAlerts
            key={tenant}
            organizationId={tenant}
            initialCaseId={attentionCase}
            revision={revision}
            pending={pending}
            openAction={openAction}
            onExpired={expired}
          />
        );
      case 'complaints':
        return (
          <Complaints
            key={tenant}
            organizationId={tenant === 'GLOBAL' ? null : tenant}
            isGlobal={isGlobal}
            revision={revision}
            pending={pending}
            openAction={openAction}
            onExpired={expired}
          />
        );
      case 'catalogue':
        return (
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
        );
      case 'credits':
        return (
          <TimeCredits
            key={tenant}
            organizationId={tenant}
            theme={theme ?? 'light'}
            userId={activeProfile.id}
            roles={localRoles}
            isGlobal={isGlobal}
            revision={revision}
            pending={pending}
            openAction={openAction}
            onExpired={expired}
          />
        );
      case 'skills':
      case 'operations':
        return (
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
        );
      case 'beneficiaries':
        return (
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
        );
      case 'wards':
        return (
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
        );
      case 'welcome-slides':
        return <WelcomeSlidesManager />;
      case 'organizations':
        return (
          <OrganizationsSection
            organizations={organizations}
            wardCounts={wardCounts}
            tenant={tenant}
            isGlobal={isGlobal}
            localRoles={localRoles}
            pending={pending}
            revision={revision}
            managed={managed}
            wardsFor={wardsFor}
            onSetManaged={setManaged}
            onSetWardsFor={setWardsFor}
            onChangeScope={changeScope}
            onChangeTab={changeTab}
            onSetStatusFilter={setStatus}
            onBumpRevision={() => setRevision((value) => value + 1)}
            openAction={openAction}
            onExpired={expired}
            formatLabel={label}
          />
        );
      case 'memberships':
        return (
          <MembershipsSection
            tenant={tenant}
            organizations={organizations}
            selectedOrg={selectedOrg}
            memberships={view.memberships}
            total={view.total}
            status={status}
            searchText={searchText}
            pendingSkillReviews={pendingSkillReviews}
            isGlobal={isGlobal}
            isStaffScope={isStaffScope}
            canManageRoles={canManageRoles}
            initialRoles={initialRoles}
            profileId={activeProfile.id}
            theme={theme}
            revision={revision}
            pending={pending}
            loading={loading}
            error={error}
            action={action}
            detail={detail}
            onChangeScope={changeScope}
            onSetStatus={setStatus}
            onSetSearchText={setSearchText}
            onSetOffset={setOffset}
            onReview={(member) => {
              void review(member);
            }}
            onCloseDetail={() => setDetail(null)}
            onBumpRevision={() => setRevision((value) => value + 1)}
            onOperationsError={handleOperationsError}
            openAction={openAction}
            onExpired={expired}
            formatLabel={label}
          />
        );
      case 'restrictions':
        return (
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
        );
      case 'closures':
        return (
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
        );
      case 'phone-recoveries':
        return (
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
        );
      case 'reports':
        return canManageRoles ? (
          <Reports
            key={tenant}
            organizationId={tenant === 'GLOBAL' ? null : tenant}
            revision={revision}
            pending={pending}
            openAction={openAction}
            onExpired={expired}
          />
        ) : null;
      case 'audit':
        return (
          <AuditTrailSection
            events={view.events}
            total={view.total}
            offset={offset}
            tenant={tenant}
            eventType={eventType}
            loading={loading}
            pending={pending}
            error={error}
            selectedOrg={selectedOrg}
            organizations={organizations}
            activityIcon={activityIcon}
            eventLabel={label}
            onChangeEventType={(value) => {
              setEventType(value);
              setOffset(0);
            }}
          />
        );
      default:
        return null;
    }
  }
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
      <AdminSidebar
        menuOpen={menuOpen}
        sidebarCollapsed={sidebarCollapsed}
        sidebarVisuallyCollapsed={sidebarVisuallyCollapsed}
        sidebarHoverExpanded={sidebarHoverExpanded}
        inert={action !== null || detail !== null || notificationsOpen}
        isGlobal={isGlobal}
        isCoordinatorOnly={isCoordinatorOnly}
        selectedOrgName={selectedOrg?.name}
        profileRole={profileRole}
        phoneDisplay={formatPhone(profile.phoneE164)}
        activeWorkspace={activeWorkspace}
        currentPageText={page?.text}
        visibleWorkspaces={visibleWorkspaces}
        expandedWorkspaces={expandedWorkspaces}
        tab={tab}
        pending={pending}
        notificationsCount={isGlobal ? 0 : notifications.length}
        mobileMenuRef={mobileMenu}
        hasSidebarDropdown={hasSidebarDropdown}
        tabAlertCount={tabAlertCount}
        onSetSidebarHoverExpanded={setSidebarHoverExpanded}
        onToggleSidebarCollapsed={() => {
          setSidebarCollapsed((collapsed) => !collapsed);
          setSidebarHoverExpanded(false);
        }}
        onToggleMenuOpen={() => setMenuOpen((open) => !open)}
        onToggleExpandedWorkspace={(workspaceId) =>
          setExpandedWorkspaces((prev) => ({ ...prev, [workspaceId]: !prev[workspaceId] }))
        }
        onExpandAndSelectWorkspace={(workspaceId) => {
          setExpandedWorkspaces((prev) => ({ ...prev, [workspaceId]: true }));
          selectWorkspace(workspaceId);
        }}
        onSelectWorkspace={selectWorkspace}
        onChangeTab={changeTab}
        onOpenNotifications={() => setNotificationsOpen(true)}
        onSignOut={() => void signOut()}
      />
      <div className="main-wrapper" inert={action !== null || detail !== null || notificationsOpen}>
        <AdminTopBar
          isMerchantOnly={isMerchantOnly}
          isGlobal={isGlobal}
          isCoordinatorOnly={isCoordinatorOnly}
          dualPortal={dualPortal}
          pending={pending}
          loading={loading}
          directoryLoading={directoryLoading}
          notificationsOpen={notificationsOpen}
          searchDisabled={pending || action !== null || detail !== null || notificationsOpen}
          tab={tab}
          tenant={tenant}
          theme={theme ?? 'light'}
          profileRole={profileRole}
          phoneDisplay={formatPhone(profile.phoneE164)}
          notificationsCount={notifications.length}
          activeWorkspace={activeWorkspace}
          currentPage={page}
          tabs={tabs}
          organizations={organizations}
          selectedOrgName={selectedOrg?.name}
          notificationsTriggerRef={notificationsTrigger}
          tabAlertCount={tabAlertCount}
          onSelectWorkspace={selectWorkspace}
          onChangeTab={changeTab}
          onChangeScope={changeScope}
          onRefresh={refreshDashboard}
          onSwitchPortal={() => setPortal(null)}
          onThemeChange={setTheme}
          onOpenNotifications={() => setNotificationsOpen(true)}
          onSignOut={signOut}
        />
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
          <WorkspaceSubnav
            isMerchantOnly={isMerchantOnly}
            isCoordinatorOnly={isCoordinatorOnly}
            pending={pending}
            tab={tab}
            tenant={tenant}
            selectedOrgName={selectedOrg?.name}
            activeWorkspace={activeWorkspace}
            currentPage={page}
            hasSidebarDropdown={hasSidebarDropdown}
            tabAlertCount={tabAlertCount}
            onChangeTab={changeTab}
          />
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
          {renderTabContent(profile)}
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
        <MobileBottomNav
          mobileMoreOpen={mobileMoreOpen}
          pending={pending}
          profileRole={profileRole}
          activeWorkspace={activeWorkspace}
          visibleWorkspaces={visibleWorkspaces}
          onSelectWorkspace={selectWorkspace}
          onSetMobileMoreOpen={setMobileMoreOpen}
          onSignOut={() => void signOut()}
        />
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
      <NotificationsDrawer
        open={notificationsOpen}
        theme={theme ?? 'light'}
        loading={notificationsLoading}
        error={notificationsError}
        notifications={notifications}
        organizations={organizations}
        canViewShopClaims={(organizationId) =>
          Boolean(
            profile &&
              approved(profile).some(
                (member) => member.organizationId === organizationId && member.roles.includes('MERCHANT'),
              ),
          )
        }
        onClose={() => setNotificationsOpen(false)}
        onRetry={() => setNotificationsRevision((value) => value + 1)}
        onOpenShopClaims={(organizationId) => {
          setNotificationsOpen(false);
          signedIn(profile!, 'merchant', organizationId);
          setPortalNotice({ org: organizationId, nonce: Date.now() });
        }}
      />
    </div>
  );
}
