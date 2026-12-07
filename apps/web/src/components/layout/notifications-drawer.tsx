'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import { AdminLoading } from '@/components/layout/admin-loading';
import { Icon } from '@/components/shared/icons';

export type AdminNotification = {
  id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, string>;
  createdAt: string;
  sentAt: string | null;
};

type NotificationsDrawerProps = {
  open: boolean;
  theme: 'light' | 'dark';
  loading: boolean;
  error: string;
  notifications: AdminNotification[];
  organizations: { id: string; name: string }[];
  canViewShopClaims: (organizationId: string | undefined) => boolean;
  onClose: () => void;
  onRetry: () => void;
  onOpenShopClaims: (organizationId: string) => void;
};

export function NotificationsDrawer({
  open,
  theme,
  loading,
  error,
  notifications,
  organizations,
  canViewShopClaims,
  onClose,
  onRetry,
  onOpenShopClaims,
}: NotificationsDrawerProps): React.ReactPortal | null {
  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <>
      <div
        className="drawer-backdrop notification-drawer-backdrop"
        onClick={onClose}
      />
      <aside
        className="drawer notification-drawer"
        data-admin-theme={theme}
        role="dialog"
        aria-modal="true"
        aria-labelledby="notification-drawer-title"
        onKeyDown={(event) => {
          if (event.key === 'Escape') onClose();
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
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="drawer-body notification-drawer-body" aria-busy={loading}>
          {loading && <AdminLoading>Loading notifications…</AdminLoading>}
          {error && (
            <div className="notification-drawer-error">
              <p className="error-message" role="alert">
                {error}
              </p>
              <button
                className="btn btn-secondary"
                type="button"
                disabled={loading}
                onClick={onRetry}
              >
                Try again
              </button>
            </div>
          )}
          {!loading && !error && notifications.length === 0 && (
            <div className="notification-empty-state">
              <span>
                <Icon name="bell" size={20} />
              </span>
              <h3>You’re all caught up</h3>
              <p>New updates for your account will appear here.</p>
            </div>
          )}
          {!error &&
            notifications.map((notification) => {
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
                    {notification.type === 'SHOP_REWARD_CLAIM' &&
                      canViewShopClaims(notification.data.organizationId) && (
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            const org = notification.data.organizationId;
                            if (org) onOpenShopClaims(org);
                          }}
                        >
                          View shop claims
                        </button>
                      )}
                    {organizationName && (
                      <span className="notification-item-scope">{organizationName}</span>
                    )}
                  </div>
                </article>
              );
            })}
          {!loading && notifications.length > 0 && (
            <p className="notification-retention-note">
              Showing your latest notifications from the past 30 days.
            </p>
          )}
        </div>
      </aside>
    </>,
    document.body,
  );
}
