import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Certificate Verification — Kottakkal Time Bank',
  description: 'Verify the authenticity of an official Kottakkal Time Bank certificate.',
};

type VerifiedCertificate = {
  valid: boolean;
  type: 'EVENT' | 'MILESTONE';
  certificateCode: string;
  organizationName: string;
  participantName: string;
  membershipNumber?: string | null;
  title: string;
  venue?: string | null;
  cohortLabel?: string | null;
  date: string;
  attendedMinutes?: number | null;
  verifiedHours?: number | null;
  mark?: string | null;
  issuedAt: string;
};

function apiOrigin(): string {
  const configured =
    process.env.API_ORIGIN || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3001';
  return configured.replace(/\/api\/?$/, '').replace(/\/+$/, '');
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
}

async function fetchVerification(code: string): Promise<VerifiedCertificate | null> {
  try {
    const res = await fetch(
      `${apiOrigin()}/api/certificates/verify/${encodeURIComponent(code)}`,
      { cache: 'no-store' },
    );
    if (!res.ok) return null;
    return (await res.json()) as VerifiedCertificate;
  } catch {
    return null;
  }
}

export default async function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const cert = await fetchVerification(code);

  return (
    <main
      style={{
        minHeight: '100vh',
        background: '#F4F6FB',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      }}
    >
      <section
        style={{
          width: '100%',
          maxWidth: '560px',
          background: '#FFFFFF',
          borderRadius: '20px',
          border: '1px solid #E2E8F0',
          boxShadow: '0 14px 36px rgba(15, 23, 42, 0.08)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            padding: '24px 28px 18px',
            borderBottom: '1px solid #EEF2F7',
            textAlign: 'center',
            background: '#FCFBF7',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- Public static branding asset. */}
          <img
            src="/branding/kottakkal-logo-horizontal.png"
            alt="Kottakkal Time Bank"
            style={{ height: '42px', width: 'auto', margin: '0 auto 12px', display: 'block' }}
          />
          <p
            style={{
              margin: 0,
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: '#475569',
            }}
          >
            Official Certificate Verification
          </p>
        </div>

        <div style={{ padding: '24px 28px 28px' }}>
          {cert ? (
            <>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  background: '#ECFDF5',
                  border: '1px solid #A7F3D0',
                  color: '#065F46',
                  fontWeight: 700,
                  fontSize: '14px',
                  marginBottom: '20px',
                }}
              >
                <span aria-hidden="true" style={{ fontSize: '18px' }}>
                  ✓
                </span>
                <span>
                  Verified Official{' '}
                  {cert.type === 'MILESTONE'
                    ? 'Volunteer Recognition Certificate'
                    : 'Certificate of Participation'}
                </span>
              </div>

              <dl
                style={{
                  display: 'grid',
                  gap: '12px',
                  margin: 0,
                  fontSize: '14px',
                }}
              >
                <Row label="Participant" value={cert.participantName} strong />
                {cert.membershipNumber && <Row label="Member ID" value={cert.membershipNumber} />}
                <Row
                  label={cert.type === 'MILESTONE' ? 'Milestone' : 'Event'}
                  value={cert.title}
                  strong
                />
                {cert.cohortLabel && <Row label="Cohort / Group" value={cert.cohortLabel} />}
                {cert.venue && <Row label="Venue" value={cert.venue} />}
                <Row
                  label={cert.type === 'MILESTONE' ? 'Awarded Date' : 'Event Date'}
                  value={formatDate(cert.date)}
                />
                {typeof cert.attendedMinutes === 'number' && cert.attendedMinutes > 0 && (
                  <Row label="Verified Attendance" value={`${cert.attendedMinutes} minutes`} />
                )}
                {typeof cert.verifiedHours === 'number' && cert.verifiedHours > 0 && (
                  <Row
                    label="Verified Volunteering"
                    value={`${Number.isInteger(cert.verifiedHours) ? cert.verifiedHours : cert.verifiedHours.toFixed(1)} hours`}
                  />
                )}
                {cert.mark && <Row label="Marks / Grade" value={cert.mark} strong />}
                <Row label="Issued By" value={cert.organizationName} />
                <Row label="Certificate ID" value={cert.certificateCode} mono />
                <Row label="Issued On" value={formatDate(cert.issuedAt)} />
              </dl>
            </>
          ) : (
            <div
              style={{
                padding: '18px',
                borderRadius: '12px',
                background: '#FEF2F2',
                border: '1px solid #FECACA',
                color: '#991B1B',
                textAlign: 'center',
              }}
            >
              <strong style={{ display: 'block', fontSize: '16px', marginBottom: '6px' }}>
                Certificate Not Found
              </strong>
              <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5 }}>
                We could not verify certificate code <code>{code}</code>. Please check the QR code
                or contact Kottakkal Time Bank.
              </p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

function Row({
  label,
  value,
  strong,
  mono,
}: {
  label: string;
  value: string;
  strong?: boolean;
  mono?: boolean;
}) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: '16px',
        paddingBottom: '10px',
        borderBottom: '1px solid #F1F5F9',
      }}
    >
      <dt style={{ color: '#64748B', fontWeight: 500, flexShrink: 0 }}>{label}</dt>
      <dd
        style={{
          margin: 0,
          textAlign: 'right',
          color: '#0F172A',
          fontWeight: strong ? 700 : 500,
          fontFamily: mono ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : 'inherit',
        }}
      >
        {value}
      </dd>
    </div>
  );
}
