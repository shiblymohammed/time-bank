'use client';

import React from 'react';
import { AdminProfileDropdown } from '@/components/layout/admin-toolbar';
import type { SidebarWorkspaceItem } from '@/components/layout/admin-sidebar';
import { BrandMark, Icon } from '@/components/shared/icons';
import { OrganizationScopeSelect } from '@/components/shared/municipality-picker';
import type { PageDefinition } from '@/lib/admin-labels';
import { SUBTAB_LABELS, type AdminTabId, type WorkspaceId } from '@/lib/admin-workspaces';

type OrganizationOption = {
  id: string;
  code: string;
  name: string;
  district: string;
  type: string;
  status: string;
};

type AdminTopBarProps = {
  isMerchantOnly: boolean;
  isGlobal: boolean;
  isCoordinatorOnly: boolean;
  dualPortal: boolean;
  pending: boolean;
  loading: boolean;
  directoryLoading: boolean;
  notificationsOpen: boolean;
  searchDisabled: boolean;
  tab: AdminTabId;
  tenant: string;
  theme: 'light' | 'dark';
  profileRole: string;
  phoneDisplay?: string | undefined;
  notificationsCount: number;
  activeWorkspace?: SidebarWorkspaceItem | undefined;
  currentPage?: PageDefinition | undefined;
  tabs: PageDefinition[];
  organizations: OrganizationOption[];
  selectedOrgName?: string | undefined;
  notificationsTriggerRef: React.RefObject<HTMLButtonElement | null>;
  tabAlertCount: (id: AdminTabId) => number;
  onSelectWorkspace: (id: WorkspaceId) => void;
  onChangeTab: (id: AdminTabId) => void;
  onChangeScope: (orgId: string) => void;
  onRefresh: () => void;
  onSwitchPortal: () => void;
  onThemeChange: (theme: 'light' | 'dark') => void;
  onOpenNotifications: () => void;
  onSignOut: () => Promise<void>;
};

export function AdminTopBar({
  isMerchantOnly,
  isGlobal,
  isCoordinatorOnly,
  dualPortal,
  pending,
  loading,
  directoryLoading,
  notificationsOpen,
  tab,
  tenant,
  theme,
  profileRole,
  phoneDisplay,
  notificationsCount,
  activeWorkspace,
  currentPage,
  organizations,
  selectedOrgName,
  notificationsTriggerRef,
  tabAlertCount,
  onSelectWorkspace,
  onChangeScope,
  onRefresh,
  onSwitchPortal,
  onThemeChange,
  onOpenNotifications,
  onSignOut,
}: AdminTopBarProps): React.JSX.Element {
  const currentTitle =
    SUBTAB_LABELS[tab]?.label ?? activeWorkspace?.displayLabel ?? currentPage?.text ?? 'Dashboard';
  const showParentCrumb = Boolean(
    activeWorkspace &&
      SUBTAB_LABELS[tab]?.label &&
      SUBTAB_LABELS[tab]?.label !== activeWorkspace.displayLabel,
  );
  const pendingCount = tabAlertCount(tab);

  return (
    <header className="sticky top-0 z-20 rounded-t-[20px] bg-tb-surface px-7 pt-5 pb-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Left: Bold Page Title + Muted Subtitle */}
        <div className="flex min-w-0 items-center gap-3">
          {isMerchantOnly ? (
            <div className="flex items-center">
              <BrandMark size={26} variant="full" />
            </div>
          ) : (
            <div className="min-w-0" aria-label="Current location">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="truncate text-[21px] leading-tight font-semibold tracking-tight text-tb-ink">
                  {currentTitle}
                </h1>
                {pendingCount > 0 && (
                  <span
                    role="status"
                    className="inline-flex items-center rounded-full bg-tb-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-tb-primary-ink"
                  >
                    {pendingCount} pending
                  </span>
                )}
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-[13px] text-tb-ink-muted">
                {showParentCrumb && activeWorkspace ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onSelectWorkspace(activeWorkspace.id)}
                      className="cursor-pointer appearance-none border-0 bg-transparent p-0 text-[13px] text-tb-ink-muted transition-colors hover:text-tb-primary-ink"
                    >
                      {activeWorkspace.displayLabel}
                    </button>
                    <span aria-hidden="true">/</span>
                    <span className="truncate">{selectedOrgName ?? 'All organizations'}</span>
                  </>
                ) : (
                  <span className="truncate">
                    {selectedOrgName ??
                      currentPage?.description ??
                      activeWorkspace?.displayDescription ??
                      'Platform overview'}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right: Uniform Soft-Lavender Pill Action Bar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div>
            <span id="organization-scope-label" className="sr-only">
              Organization scope
            </span>
            {isCoordinatorOnly ? (
              <div className="inline-flex h-9 items-center gap-2 rounded-full bg-tb-primary-soft px-3.5 text-[13px] font-medium text-tb-primary-ink">
                <Icon name="organizations" size={15} />
                <span>{selectedOrgName ?? 'Organization'}</span>
              </div>
            ) : (
              <OrganizationScopeSelect
                organizations={organizations}
                value={tenant}
                includeGlobal={isGlobal}
                disabled={pending || directoryLoading}
                onChange={onChangeScope}
              />
            )}
          </div>

          <button
            type="button"
            disabled={pending || loading || directoryLoading}
            onClick={onRefresh}
            aria-label="Refresh data"
            title={loading ? 'Refreshing…' : 'Refresh data'}
            className="inline-flex h-9 cursor-pointer appearance-none items-center gap-2 rounded-full border-0 bg-tb-primary-soft px-4 text-[13px] font-medium text-tb-primary-ink transition-colors hover:bg-tb-primary/15 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className={loading ? 'inline-flex animate-spin' : 'inline-flex'}>
              <Icon name="refresh" size={15} />
            </span>
            <span className="hidden sm:inline">{loading ? 'Syncing' : 'Refresh'}</span>
          </button>

          <button
            type="button"
            onClick={() => onThemeChange(theme === 'dark' ? 'light' : 'dark')}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 cursor-pointer appearance-none items-center gap-2 rounded-full border-0 bg-tb-primary-soft px-4 text-[13px] font-medium text-tb-primary-ink transition-colors hover:bg-tb-primary/15"
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={15} />
            <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>

          <button
            ref={notificationsTriggerRef}
            type="button"
            title="Notifications"
            aria-label="Notifications"
            aria-expanded={notificationsOpen}
            onClick={onOpenNotifications}
            className="relative inline-flex h-9 cursor-pointer appearance-none items-center gap-2 rounded-full border-0 bg-tb-primary-soft px-4 text-[13px] font-medium text-tb-primary-ink transition-colors hover:bg-tb-primary/15"
          >
            <Icon name="bell" size={15} />
            <span className="hidden sm:inline">Notification</span>
            {!isGlobal && notificationsCount > 0 && (
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-tb-primary px-1 text-[10px] font-bold text-white">
                {notificationsCount}
              </span>
            )}
          </button>

          {dualPortal && (
            <button
              type="button"
              onClick={onSwitchPortal}
              className="inline-flex h-9 cursor-pointer appearance-none items-center rounded-full border border-tb-border bg-tb-surface px-4 text-[13px] font-medium text-tb-ink transition-colors hover:border-tb-primary hover:text-tb-primary-ink"
            >
              Switch portal
            </button>
          )}

          <div className={isMerchantOnly ? '' : 'min-[901px]:hidden'}>
            <AdminProfileDropdown
              role={profileRole}
              phone={phoneDisplay}
              pending={pending}
              onSignOut={onSignOut}
            />
          </div>
        </div>
      </div>
    </header>
  );
}

type WorkspaceSubnavProps = {
  isMerchantOnly: boolean;
  isCoordinatorOnly: boolean;
  pending: boolean;
  tab: AdminTabId;
  tenant: string;
  selectedOrgName?: string | undefined;
  activeWorkspace?: SidebarWorkspaceItem | undefined;
  currentPage?: PageDefinition | undefined;
  hasSidebarDropdown: (id: WorkspaceId, count: number) => boolean;
  tabAlertCount: (id: AdminTabId) => number;
  onChangeTab: (id: AdminTabId) => void;
};

export function WorkspaceSubnav({
  isMerchantOnly,
  isCoordinatorOnly,
  pending,
  tab,
  tenant,
  selectedOrgName,
  activeWorkspace,
  currentPage,
  hasSidebarDropdown,
  tabAlertCount,
  onChangeTab,
}: WorkspaceSubnavProps): React.JSX.Element | null {
  if (isMerchantOnly || tab === 'overview' || (tab === 'wards' && tenant !== 'GLOBAL')) {
    return null;
  }

  if (activeWorkspace?.id === 'people') {
    return (
      <div className="pw-top-strip">
        <div className="pw-top-title">
          <h1>{SUBTAB_LABELS[tab]?.label ?? activeWorkspace.displayLabel}</h1>
          {selectedOrgName && <span className="pw-top-org">{selectedOrgName}</span>}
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
                : (meta?.label ?? subItem.text);
            return (
              <button
                key={subItem.id}
                type="button"
                role="tab"
                id={`subtab-${subItem.id}`}
                aria-selected={active}
                className={`pw-subtab ${active ? 'active' : ''}`}
                disabled={pending}
                onClick={() => onChangeTab(subItem.id)}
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
    );
  }

  return (
    <>
      {activeWorkspace && activeWorkspace.visibleTabs.length > 1 && (
        <nav
          className={`mb-4 flex flex-wrap gap-2 ${
            hasSidebarDropdown(activeWorkspace.id, activeWorkspace.visibleTabs.length)
              ? 'min-[901px]:hidden'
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
                : (meta?.label ?? subItem.text);
            return (
              <button
                key={subItem.id}
                type="button"
                role="tab"
                id={`subtab-${subItem.id}`}
                aria-selected={active}
                disabled={pending}
                onClick={() => onChangeTab(subItem.id)}
                className={[
                  'inline-flex cursor-pointer appearance-none items-center gap-2 rounded-full border-0 px-3.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-50',
                  active
                    ? 'bg-tb-dark-pill text-white'
                    : 'bg-tb-surface-muted text-tb-ink-muted hover:text-tb-ink',
                ].join(' ')}
              >
                <Icon name={subItem.icon} size={14} />
                <span>{subLabel}</span>
                {count > 0 && (
                  <span
                    role="status"
                    className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-tb-primary px-1 text-[10px] font-bold text-white"
                  >
                    {count}
                    <span className="sr-only"> pending</span>
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      )}
      {!activeWorkspace && currentPage && (
        <div className="mb-4">
          <h2 className="text-base font-semibold text-tb-ink">{currentPage.text}</h2>
          <p className="text-xs text-tb-ink-muted">{currentPage.description}</p>
        </div>
      )}
    </>
  );
}
