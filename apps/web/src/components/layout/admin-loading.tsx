import { BrandMark } from '@/components/shared/icons';

export function AdminLoading({ children }: { children: string }) {
  return (
    <div className="admin-loading" role="status">
      <span className="admin-loading-spinner" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

export function AdminSessionLoading({
  theme = 'system',
}: {
  theme?: 'light' | 'dark' | 'system';
}) {
  return (
    <main className="admin-loader-screen" data-admin-theme={theme}>
      <div className="admin-loader-minimal" role="status" aria-live="polite">
        <div className="admin-loader-logo">
          <BrandMark size={36} variant="full" />
        </div>
        <div className="admin-loader-track" aria-hidden="true">
          <span className="admin-loader-fill" />
        </div>
        <p className="admin-loader-caption">Loading workspace…</p>
      </div>
    </main>
  );
}
