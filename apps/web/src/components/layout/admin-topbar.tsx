'use client';

import React from 'react';
import {
  AdminPageSearch,
  AdminProfileDropdown,
  AdminThemeButton,
} from '@/components/layout/admin-toolbar';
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
  searchDisabled,
  tab,
  tenant,
  theme,
  profileRole,
  phoneDisplay,
  notificationsCount,
  activeWorkspace,
  currentPage,
  tabs,
  organizations,
  selectedOrgName,
  notificationsTriggerRef,
  tabAlertCount,
  onSelectWorkspace,
  onChangeTab,
  onChangeScope,
  onRefresh,
  onSwitchPortal,
  onThemeChange,
  onOpenNotifications,
  onSignOut,
}: AdminTopBarProps): React.JSX.Element {
  return (
    <header className="top-bar admin-topbar ls-header">
      <div className="top-bar-inner admin-unified-toolbar ls-header-inner">
        <div className="ls-header-left">
          {isMerchantOnly ? (
            <div className="merchant-portal-brand">
              <BrandMark size={26} variant="full" />
            </div>
          ) : (
            <div className="ls-breadcrumb" aria-label="Current location">
              <span className="ls-header-badge-icon" aria-hidden="true">
                <Icon name={activeWorkspace?.icon ?? currentPage?.icon ?? 'overview'} size={17} />
              </span>
              <div className="ls-crumb-trail">
                {activeWorkspace &&
                  SUBTAB_LABELS[tab]?.label &&
                  SUBTAB_LABELS[tab]?.label !== activeWorkspace.displayLabel && (
                    <>
                      <button
                        type="button"
                        className="ls-crumb-parent-btn"
                        onClick={() => onSelectWorkspace(activeWorkspace.id)}
                      >
                        {activeWorkspace.displayLabel}
                      </button>
                      <span className="ls-crumb-sep" aria-hidden="true">
                        /
                      </span>
                    </>
                  )}
                <strong className="ls-crumb-current">
                  {SUBTAB_LABELS[tab]?.label ??
                    activeWorkspace?.displayLabel ??
                    currentPage?.text ??
                    'Dashboard'}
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

        {!isMerchantOnly && (
          <div className="ls-header-center">
            <AdminPageSearch pages={tabs} disabled={searchDisabled} onSelect={onChangeTab} />
          </div>
        )}

        <div className="ls-header-right">
          <div className="scope-label">
            <span id="organization-scope-label" className="sr-only">
              Organization scope
            </span>
            {isCoordinatorOnly ? (
              <div className="scope-select">
                <div className="scope-select-trigger">
                  <span className="scope-current-icon">
                    <Icon name="organizations" />
                  </span>
                  <span className="scope-current-text">
                    <strong>{selectedOrgName ?? 'Organization'}</strong>
                  </span>
                </div>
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

          <span className="ls-header-divider" aria-hidden="true" />

          <div className="ls-header-actions">
            <button
              type="button"
              className={`ls-header-icon-btn ${loading ? 'is-spinning' : ''}`}
              disabled={pending || loading || directoryLoading}
              onClick={onRefresh}
              aria-label="Refresh data"
              title={loading ? 'Refreshing…' : 'Refresh data'}
            >
              <Icon name="refresh" size={16} />
            </button>
            {dualPortal && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={onSwitchPortal}>
                Switch portal
              </button>
            )}
            <AdminThemeButton theme={theme} onChange={onThemeChange} />
            <button
              className="ls-header-icon-btn ls-header-bell-btn"
              ref={notificationsTriggerRef}
              type="button"
              title="Notifications"
              aria-label="Notifications"
              aria-expanded={notificationsOpen}
              onClick={onOpenNotifications}
            >
              <Icon name="bell" size={16} />
              {!isGlobal && notificationsCount > 0 && (
                <span className="ls-bell-pill">{notificationsCount}</span>
              )}
            </button>
            <div className={isMerchantOnly ? '' : 'ls-header-profile-mobile-only'}>
              <AdminProfileDropdown
                role={profileRole}
                phone={phoneDisplay}
                pending={pending}
                onSignOut={onSignOut}
              />
            </div>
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
  if (isMerchantOnly || (tab === 'wards' && tenant !== 'GLOBAL')) {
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
      <div className="page-title admin-content-heading workspace-heading workspace-heading-clean">
        <div>
          {tab !== 'overview' && (
            <span className="overview-eyebrow">
              {isMerchantOnly ? 'Merchant portal' : activeWorkspace?.displayLabel ?? currentPage?.text}
            </span>
          )}
          <h1>
            {isMerchantOnly
              ? 'My Shop & Rewards'
              : tab === 'overview'
                ? 'Dashboard overview'
                : activeWorkspace?.displayLabel ?? currentPage?.text}
          </h1>
          <p>
            {isMerchantOnly
              ? 'Manage your shop profile, offers, and member reward claims.'
              : tab === 'overview'
                ? 'Review pending work and track participation across municipalities.'
                : currentPage?.description ?? activeWorkspace?.displayDescription}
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
                onClick={() => onChangeTab(subItem.id)}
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
  );
}
