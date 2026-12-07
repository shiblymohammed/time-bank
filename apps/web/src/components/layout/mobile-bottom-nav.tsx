'use client';

import React from 'react';
import type { SidebarWorkspaceItem } from '@/components/layout/admin-sidebar';
import { Icon } from '@/components/shared/icons';
import type { WorkspaceId } from '@/lib/admin-workspaces';

type MobileBottomNavProps = {
  mobileMoreOpen: boolean;
  pending: boolean;
  profileRole: string;
  activeWorkspace?: SidebarWorkspaceItem | undefined;
  visibleWorkspaces: SidebarWorkspaceItem[];
  onSelectWorkspace: (id: WorkspaceId) => void;
  onSetMobileMoreOpen: (open: boolean) => void;
  onSignOut: () => void;
};

const PRIMARY_MOBILE_WORKSPACES = [
  { id: 'home', label: 'Home' },
  { id: 'people', label: 'People' },
  { id: 'requests', label: 'Requests' },
  { id: 'catalogue', label: 'Catalogue' },
] as const;

export function MobileBottomNav({
  mobileMoreOpen,
  pending,
  profileRole,
  activeWorkspace,
  visibleWorkspaces,
  onSelectWorkspace,
  onSetMobileMoreOpen,
  onSignOut,
}: MobileBottomNavProps): React.JSX.Element {
  const overflowWorkspaces = visibleWorkspaces.filter(
    (w) => !['home', 'people', 'requests', 'catalogue'].includes(w.id),
  );
  const moreHasAlerts =
    visibleWorkspaces
      .filter((w) => ['community', 'credits', 'safety', 'system'].includes(w.id))
      .reduce((sum, w) => sum + w.badgeCount, 0) > 0;

  return (
    <>
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        {PRIMARY_MOBILE_WORKSPACES.map((entry) => {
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
                onSetMobileMoreOpen(false);
                onSelectWorkspace(ws.id);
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
          onClick={() => onSetMobileMoreOpen(true)}
        >
          <span className="mobile-bottom-icon">
            <Icon name="moreHorizontal" size={20} />
            {moreHasAlerts && <span className="mobile-bottom-dot" aria-hidden="true" />}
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
            if (event.target === event.currentTarget) onSetMobileMoreOpen(false);
          }}
        >
          <div className="mobile-more-sheet">
            <div className="mobile-more-head">
              <strong>More workspaces</strong>
              <button
                type="button"
                className="icon-button"
                aria-label="Close"
                onClick={() => onSetMobileMoreOpen(false)}
              >
                <Icon name="close" size={16} />
              </button>
            </div>
            <div className="mobile-more-list">
              {overflowWorkspaces.map((ws) => (
                <button
                  key={ws.id}
                  type="button"
                  className={`mobile-more-item ${activeWorkspace?.id === ws.id ? 'active' : ''}`}
                  onClick={() => {
                    onSetMobileMoreOpen(false);
                    onSelectWorkspace(ws.id);
                  }}
                >
                  <Icon name={ws.icon} size={18} />
                  <span>{ws.displayLabel}</span>
                  {ws.badgeCount > 0 && <span className="nav-alert-count">{ws.badgeCount}</span>}
                </button>
              ))}
              <button
                type="button"
                className="mobile-more-item mobile-more-signout"
                disabled={pending}
                onClick={() => {
                  onSetMobileMoreOpen(false);
                  onSignOut();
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
  );
}
