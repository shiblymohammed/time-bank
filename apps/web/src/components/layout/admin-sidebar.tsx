'use client';

import type React from 'react';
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
  return (
    <aside
      className="sidebar"
      data-menu-open={menuOpen}
      data-collapsed={sidebarVisuallyCollapsed}
      data-hover-expanded={sidebarCollapsed && sidebarHoverExpanded ? 'true' : undefined}
      onMouseEnter={() => {
        if (sidebarCollapsed) onSetSidebarHoverExpanded(true);
      }}
      onMouseLeave={() => onSetSidebarHoverExpanded(false)}
      inert={inert}
    >
      <div className="brand-badge modern-brand-badge">
        <div className="brand-lockup">
          <div className="super-brand-lockup" aria-label="TimeBank Admin">
            <span className="super-brand-mark" aria-hidden="true">TB</span>
            {!sidebarVisuallyCollapsed && (
              <span className="super-brand-copy">
                <span className="brand-title">TimeBank</span>
                <span className="brand-subtitle">
                  {isGlobal ? 'Super Admin' : selectedOrgName ?? profileRole}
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
          onClick={onToggleSidebarCollapsed}
        >
          <Icon name={sidebarCollapsed ? 'panelLeftOpen' : 'panelLeftClose'} size={16} />
        </button>
      </div>
      <button
        className="sidebar-menu-toggle"
        type="button"
        ref={mobileMenuRef}
        aria-expanded={menuOpen}
        aria-controls="dashboard-navigation"
        onClick={onToggleMenuOpen}
      >
        <span>
          Menu <small>{activeWorkspace?.displayLabel ?? currentPageText}</small>
        </span>
        <Icon name="chevronRight" />
      </button>
      <nav className="nav-group" id="dashboard-navigation" aria-label="Dashboard">
        {WORKSPACE_GROUPS.map((group, index) => {
          const items = visibleWorkspaces.filter((workspace) => workspace.group === group);
          if (items.length === 0) return null;
          const headingId = `dashboard-nav-group-${index}`;
          return (
            <div
              className="workspace-nav-section"
              key={group}
              role={group ? 'group' : undefined}
              aria-labelledby={group ? headingId : undefined}
            >
              {group && (
                <div className="nav-section" id={headingId}>
                  {group}
                </div>
              )}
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
                          if (isActive) onToggleExpandedWorkspace(workspace.id);
                          else onExpandAndSelectWorkspace(workspace.id);
                        } else {
                          onSelectWorkspace(workspace.id);
                        }
                      }}
                    >
                      <Icon name={workspace.icon} />
                      <span className="workspace-nav-label">{workspace.displayLabel}</span>
                      {workspace.badgeCount > 0 &&
                        (!useDropdown || !isExpanded || sidebarVisuallyCollapsed) && (
                          <span className="nav-alert-count" role="status">
                            {workspace.badgeCount}
                            <span className="sr-only"> pending</span>
                          </span>
                        )}
                      {useDropdown && (
                        <span
                          className={`sidebar-caret ${isExpanded ? 'is-open' : ''}`}
                          aria-hidden="true"
                        >
                          <Icon name="chevronDown" size={14} />
                        </span>
                      )}
                    </button>

                    {useDropdown && isExpanded && !sidebarVisuallyCollapsed && (
                      <div
                        className="sidebar-dropdown"
                        role="group"
                        aria-label={`${workspace.displayLabel} sections`}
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
                              className={`sidebar-subitem ${subActive ? 'active' : ''}`}
                              aria-current={subActive ? 'page' : undefined}
                              disabled={pending}
                              onClick={() => onChangeTab(subItem.id)}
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
          <button type="button" className="nav-item" onClick={onOpenNotifications}>
            <Icon name="bell" />
            <span className="workspace-nav-label">Notifications</span>
            {!isGlobal && notificationsCount > 0 && (
              <span className="nav-alert-count">{notificationsCount}</span>
            )}
          </button>
        </div>
      )}
      <div className="sidebar-bottom">
        <div className="sidebar-account" aria-label="Signed-in account">
          <span
            className="sidebar-account-avatar"
            title={`${profileRole}${phoneDisplay ? ` · ${phoneDisplay}` : ''}`}
          >
            <Icon name="user" size={17} />
          </span>
          <span className="sidebar-account-details">
            <strong>{profileRole}</strong>
            <small>{phoneDisplay}</small>
          </span>
          <button
            type="button"
            className="sidebar-signout-btn"
            title="Sign out"
            aria-label="Sign out"
            disabled={pending}
            onClick={onSignOut}
          >
            <Icon name="logout" size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}
