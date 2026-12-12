'use client';

import React, { useState } from 'react';
import { Icon, type IconName } from '@/components/shared/icons';
import type { PageDefinition } from '@/lib/admin-labels';
import {
  SUBTAB_LABELS,
  WORKSPACE_GROUPS,
  type AdminTabId,
  type WorkspaceId,
} from '@/lib/admin-workspaces';

export type SidebarWorkspaceItem = {
  id: WorkspaceId;
  icon: IconName;
  group: string;
  displayLabel: string;
  displayDescription: string;
  visibleTabs: PageDefinition[];
  badgeCount: number;
};

export type AdminSidebarProps = {
  menuOpen: boolean;
  sidebarCollapsed: boolean;
  sidebarVisuallyCollapsed: boolean;
  sidebarHoverExpanded: boolean;
  inert: boolean;
  isGlobal: boolean;
  isCoordinatorOnly: boolean;
  selectedOrgName?: string | undefined;
  profileRole: string;
  phoneDisplay?: string | undefined;
  activeWorkspace?: SidebarWorkspaceItem | undefined;
  currentPageText?: string | undefined;
  visibleWorkspaces: SidebarWorkspaceItem[];
  expandedWorkspaces: Partial<Record<WorkspaceId, boolean>>;
  tab: AdminTabId;
  pending: boolean;
  notificationsCount: number;
  mobileMenuRef: React.RefObject<HTMLButtonElement | null>;
  hasSidebarDropdown: (id: WorkspaceId, count: number) => boolean;
  tabAlertCount: (id: AdminTabId) => number;
  onSetSidebarHoverExpanded: (value: boolean) => void;
  onToggleSidebarCollapsed: () => void;
  onToggleMenuOpen: () => void;
  onToggleExpandedWorkspace: (id: WorkspaceId) => void;
  onExpandAndSelectWorkspace: (id: WorkspaceId) => void;
  onSelectWorkspace: (id: WorkspaceId) => void;
  onChangeTab: (tab: AdminTabId) => void;
  onOpenNotifications: () => void;
  onSignOut: () => void;
};

export function AdminSidebar({
  menuOpen,
  sidebarCollapsed,
  sidebarVisuallyCollapsed,
  sidebarHoverExpanded,
  inert,
  isGlobal,
  isCoordinatorOnly,
  selectedOrgName,
  profileRole,
  phoneDisplay,
  activeWorkspace,
  currentPageText,
  visibleWorkspaces,
  expandedWorkspaces,
  tab,
  pending,
  notificationsCount,
  mobileMenuRef,
  hasSidebarDropdown,
  tabAlertCount,
  onSetSidebarHoverExpanded,
  onToggleSidebarCollapsed,
  onToggleMenuOpen,
  onToggleExpandedWorkspace,
  onExpandAndSelectWorkspace,
  onSelectWorkspace,
  onChangeTab,
  onOpenNotifications,
  onSignOut,
}: AdminSidebarProps) {
  const [navFilter, setNavFilter] = useState('');
  const normalizedFilter = navFilter.trim().toLowerCase();

  return (
    <aside
      data-menu-open={menuOpen}
      data-collapsed={sidebarVisuallyCollapsed}
      data-hover-expanded={sidebarCollapsed && sidebarHoverExpanded ? 'true' : undefined}
      onMouseEnter={() => {
        if (sidebarCollapsed) onSetSidebarHoverExpanded(true);
      }}
      onMouseLeave={() => onSetSidebarHoverExpanded(false)}
      inert={inert}
      className={[
        'sticky top-0 z-30 flex h-dvh shrink-0 flex-col bg-tb-sidebar-bg text-tb-sidebar-ink transition-[width,padding] duration-200 ease-out select-none',
        sidebarVisuallyCollapsed ? 'w-[78px] px-3 py-5' : 'w-[264px] px-4 py-5',
        menuOpen ? 'fixed inset-y-0 left-0 flex shadow-2xl' : 'hidden min-[901px]:flex',
      ].join(' ')}
    >
      {/* Top Profile Header */}
      <div
        className={[
          'mb-5 flex items-center gap-3',
          sidebarVisuallyCollapsed ? 'justify-center' : 'justify-between',
        ].join(' ')}
      >
        <div className="flex min-w-0 items-center gap-3" aria-label="TimeBank Admin">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f7c948] text-xs font-extrabold tracking-tight text-[#14141b]"
            aria-hidden="true"
          >
            TB
          </span>
          {!sidebarVisuallyCollapsed && (
            <span className="flex min-w-0 flex-col leading-snug">
              <span className="truncate text-[15px] font-semibold text-white">TimeBank</span>
              <span className="truncate text-[12px] text-tb-sidebar-muted">
                {isGlobal ? 'Super Admin' : (selectedOrgName ?? profileRole)}
              </span>
            </span>
          )}
        </div>

        {!sidebarVisuallyCollapsed && (
          <button
            type="button"
            className="flex h-9 w-9 shrink-0 cursor-pointer appearance-none items-center justify-center rounded-full border-0 bg-[#242429] text-[#d4d4dc] transition-colors hover:bg-[#2f2f36] hover:text-white"
            aria-label={sidebarCollapsed ? 'Pin sidebar open' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Pin sidebar open' : 'Collapse sidebar (hover to expand)'}
            aria-expanded={!sidebarVisuallyCollapsed}
            aria-controls="dashboard-navigation"
            onClick={onToggleSidebarCollapsed}
          >
            <Icon name={sidebarCollapsed ? 'panelLeftOpen' : 'panelLeftClose'} size={16} />
          </button>
        )}
      </div>

      {/* Collapsed expand button */}
      {sidebarVisuallyCollapsed && (
        <button
          type="button"
          className="mx-auto mb-4 flex h-9 w-9 cursor-pointer appearance-none items-center justify-center rounded-full border-0 bg-[#242429] text-[#d4d4dc] transition-colors hover:bg-[#2f2f36] hover:text-white"
          aria-label="Pin sidebar open"
          title="Pin sidebar open"
          aria-expanded={false}
          aria-controls="dashboard-navigation"
          onClick={onToggleSidebarCollapsed}
        >
          <Icon name="panelLeftOpen" size={16} />
        </button>
      )}

      {/* Mobile menu toggle */}
      <button
        type="button"
        ref={mobileMenuRef}
        aria-expanded={menuOpen}
        aria-controls="dashboard-navigation"
        onClick={onToggleMenuOpen}
        className="mb-4 flex w-full cursor-pointer appearance-none items-center justify-between rounded-full border-0 bg-tb-sidebar-surface px-4 py-2.5 text-xs font-medium text-tb-sidebar-ink min-[901px]:hidden"
      >
        <span>
          Menu <small className="ml-1 text-tb-sidebar-muted">{activeWorkspace?.displayLabel ?? currentPageText}</small>
        </span>
        <Icon name="chevronRight" size={14} />
      </button>

      {/* Pill Search Input */}
      {!sidebarVisuallyCollapsed && (
        <div className="relative mb-6">
          <input
            type="search"
            value={navFilter}
            onChange={(event) => setNavFilter(event.target.value)}
            placeholder="Search"
            aria-label="Filter navigation"
            className="h-10 w-full rounded-full border border-transparent bg-tb-sidebar-surface pr-10 pl-4 text-[13px] text-white placeholder:text-tb-sidebar-muted focus:border-tb-primary/60 focus:outline-none"
          />
          <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-[#c8c8d2]">
            <Icon name="search" size={16} />
          </span>
        </div>
      )}

      {/* Scrollable Navigation Groups */}
      <nav
        id="dashboard-navigation"
        aria-label="Dashboard"
        className="flex-1 space-y-6 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {WORKSPACE_GROUPS.map((group, index) => {
          const items = visibleWorkspaces.filter((workspace) => {
            if (workspace.group !== group) return false;
            if (!normalizedFilter) return true;
            const matchesWorkspace = workspace.displayLabel.toLowerCase().includes(normalizedFilter);
            const matchesTab = workspace.visibleTabs.some((t) =>
              t.text.toLowerCase().includes(normalizedFilter),
            );
            return matchesWorkspace || matchesTab;
          });
          if (items.length === 0) return null;
          const headingId = `dashboard-nav-group-${index}`;
          return (
            <div
              key={group}
              role={group ? 'group' : undefined}
              aria-labelledby={group ? headingId : undefined}
              className="space-y-1"
            >
              {group && !sidebarVisuallyCollapsed && (
                <div
                  id={headingId}
                  className="mb-2 px-4 text-[11px] font-medium tracking-[0.06em] text-tb-sidebar-muted uppercase"
                >
                  {group}
                </div>
              )}
              {items.map((workspace) => {
                const isActive = activeWorkspace?.id === workspace.id;
                const useDropdown = hasSidebarDropdown(workspace.id, workspace.visibleTabs.length);
                const isExpanded = Boolean(expandedWorkspaces[workspace.id]) || Boolean(normalizedFilter);
                return (
                  <div key={workspace.id} className="space-y-1">
                    <button
                      type="button"
                      id={`nav-workspace-${workspace.id}`}
                      aria-current={isActive ? 'page' : undefined}
                      aria-expanded={useDropdown ? isExpanded : undefined}
                      title={`${workspace.displayLabel}: ${workspace.displayDescription}`}
                      disabled={pending}
                      onClick={() => {
                        if (useDropdown && !sidebarVisuallyCollapsed) {
                          if (isActive) onToggleExpandedWorkspace(workspace.id);
                          else onExpandAndSelectWorkspace(workspace.id);
                        } else {
                          onSelectWorkspace(workspace.id);
                        }
                      }}
                      className={[
                        'group flex w-full cursor-pointer appearance-none items-center gap-3.5 rounded-full border-0 text-left text-[14px] transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50',
                        sidebarVisuallyCollapsed ? 'justify-center px-0 py-3' : 'px-4 py-3',
                        isActive
                          ? 'bg-tb-primary font-medium text-white'
                          : 'bg-transparent font-normal text-[#d4d4dc] hover:bg-tb-sidebar-surface hover:text-white',
                      ].join(' ')}
                    >
                      <span
                        className={[
                          'flex shrink-0 items-center justify-center',
                          isActive ? 'text-white' : 'text-[#d4d4dc] group-hover:text-white',
                        ].join(' ')}
                      >
                        <Icon name={workspace.icon} size={19} />
                      </span>
                      {!sidebarVisuallyCollapsed && (
                        <>
                          <span className="min-w-0 flex-1 truncate">{workspace.displayLabel}</span>
                          {workspace.badgeCount > 0 && (!useDropdown || !isExpanded) && (
                            <span
                              role="status"
                              className={[
                                'inline-flex h-6 min-w-[24px] items-center justify-center rounded-full px-1.5 text-[11px] font-semibold',
                                isActive ? 'bg-white/20 text-white' : 'bg-tb-primary text-white',
                              ].join(' ')}
                            >
                              {workspace.badgeCount}
                              <span className="sr-only"> pending</span>
                            </span>
                          )}
                          {useDropdown && (
                            <span
                              className={[
                                'inline-flex shrink-0 text-current opacity-75 transition-transform duration-150',
                                isExpanded ? 'rotate-180' : '',
                              ].join(' ')}
                              aria-hidden="true"
                            >
                              <Icon name="chevronDown" size={14} />
                            </span>
                          )}
                        </>
                      )}
                    </button>

                    {useDropdown && isExpanded && !sidebarVisuallyCollapsed && (
                      <div
                        role="group"
                        aria-label={`${workspace.displayLabel} sections`}
                        className="ml-6 space-y-0.5 border-l border-tb-sidebar-border pl-3.5"
                      >
                        {workspace.visibleTabs.map((subItem) => {
                          const subActive = tab === subItem.id;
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
                              id={`nav-sub-${subItem.id}`}
                              aria-current={subActive ? 'page' : undefined}
                              disabled={pending}
                              onClick={() => onChangeTab(subItem.id)}
                              className={[
                                'flex w-full cursor-pointer appearance-none items-center gap-2.5 rounded-full border-0 px-3 py-2 text-left text-[12.5px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                                subActive
                                  ? 'bg-tb-sidebar-surface font-medium text-white'
                                  : 'bg-transparent font-normal text-tb-sidebar-muted hover:bg-tb-sidebar-surface/60 hover:text-white',
                              ].join(' ')}
                            >
                              <span
                                className={[
                                  'h-1.5 w-1.5 shrink-0 rounded-full',
                                  subActive ? 'bg-tb-primary' : 'bg-tb-sidebar-muted/50',
                                ].join(' ')}
                                aria-hidden="true"
                              />
                              <span className="min-w-0 flex-1 truncate">{subLabel}</span>
                              {count > 0 && (
                                <span
                                  role="status"
                                  className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-tb-primary px-1 text-[10px] font-semibold text-white"
                                >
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

        {!sidebarVisuallyCollapsed && (
          <div className="space-y-1">
            <button
              type="button"
              onClick={onOpenNotifications}
              className="flex w-full cursor-pointer appearance-none items-center gap-3.5 rounded-full border-0 bg-transparent px-4 py-3 text-left text-[14px] font-normal text-[#d4d4dc] transition-colors hover:bg-tb-sidebar-surface hover:text-white"
            >
              <Icon name="bell" size={19} />
              <span className="min-w-0 flex-1 truncate">Notifications</span>
              {!isGlobal && notificationsCount > 0 && (
                <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-full bg-tb-primary px-1.5 text-[11px] font-semibold text-white">
                  {notificationsCount}
                </span>
              )}
            </button>
          </div>
        )}
      </nav>

      {/* Bottom Floating Card (matching reference card geometry + subtle wave accent) */}
      <div className="mt-4 pt-2">
        <div
          aria-label="Signed-in account"
          className={[
            'relative overflow-hidden rounded-2xl bg-tb-sidebar-card',
            sidebarVisuallyCollapsed ? 'flex justify-center p-2.5' : 'p-4',
          ].join(' ')}
        >
          {!sidebarVisuallyCollapsed && (
            <svg
              aria-hidden="true"
              viewBox="0 0 120 90"
              fill="none"
              className="pointer-events-none absolute -top-2 -right-2 h-24 w-28 text-white opacity-[0.07]"
            >
              <path
                d="M10 10C22 45 34 -10 46 38C58 86 70 4 82 50C94 96 106 18 118 62"
                stroke="currentColor"
                strokeWidth="7"
                strokeLinecap="round"
              />
            </svg>
          )}

          <div className="relative z-10 flex items-start gap-2.5">
            <span
              className="mt-0.5 flex shrink-0 items-center justify-center text-white"
              title={`${profileRole}${phoneDisplay ? ` · ${phoneDisplay}` : ''}`}
            >
              <Icon name="user" size={19} />
            </span>
            {!sidebarVisuallyCollapsed && (
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13.5px] font-semibold text-white">{profileRole}</div>
                <p className="mt-1 text-[11.5px] leading-snug text-tb-sidebar-muted">
                  {phoneDisplay ?? (isGlobal ? 'Platform-wide governance access' : 'Municipality staff workspace')}
                </p>
              </div>
            )}
          </div>

          {!sidebarVisuallyCollapsed && (
            <button
              type="button"
              title="Sign out"
              aria-label="Sign out"
              disabled={pending}
              onClick={onSignOut}
              className="relative z-10 mt-3.5 flex w-full cursor-pointer appearance-none items-center justify-center gap-2 rounded-full border-0 bg-tb-primary px-4 py-2.5 text-[12.5px] font-medium text-white transition-colors hover:bg-tb-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
