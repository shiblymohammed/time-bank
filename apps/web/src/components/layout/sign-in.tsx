'use client';

import { useEffect, useRef, useState } from 'react';
import { AdminLoginAlert, AdminLoginButton } from '@/components/layout/admin-sign-in-layout';
import { Icon } from '@/components/shared/icons';
import { api, ApiError } from '@/lib/api';
import { firebaseMessage, sendPhoneCode, type FirebaseWebConfig } from '@/lib/firebase-phone';

export type Profile = {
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

export const needsStaffCode = (profile: Profile) =>
  Boolean(profile.staffCheck?.required && !profile.staffCheck.verified);

function VerificationCode({
  value,
  onChange,
  busy,
  invalid,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  busy: boolean;
  invalid: boolean;
  label: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    input.current?.focus();
  }, []);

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

export function SignIn({ onSignedIn }: { onSignedIn: (profile: Profile) => void }) {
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
        if (!controller.signal.aborted) {
          setFirebase(config.apiKey ? (config as FirebaseWebConfig) : null);
        }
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
          action: 'request-code',
          phone: normalized,
        });
        setCode(result.devOtp ?? '');
        setDevelopment(Boolean(result.devOtp));
      }
      setSent(true);
    } catch (cause) {
      setError(
        firebaseMessage(cause) ??
          (cause instanceof Error ? cause.message : 'Could not send a code. Try again.'),
      );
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
      if (
        cause instanceof ApiError &&
        cause.status === 403 &&
        cause.message === 'This dashboard requires staff or merchant access'
      ) {
        resetNumber();
        setError(
          'This number has no approved staff or merchant access. Use the number linked to your admin account or ask your administrator to check your role.',
        );
      } else {
        setError(
          firebaseMessage(cause) ??
            (cause instanceof Error ? cause.message : 'Could not verify the code. Try again.'),
        );
      }
    } finally {
      setAction(null);
    }
  }

  return (
    <div key={sent ? 'phone-code' : 'phone-number'} className="admin-login-step">
      {sent && <p className="admin-login-step-label">Phone verification</p>}
      <h1 id="admin-login-title">{sent ? 'Enter your code' : 'Welcome back'}</h1>
      <p>
        {sent
          ? development
            ? 'Enter the 6-digit test code.'
            : `Enter the 6-digit code sent to ${normalized}.`
          : 'Sign in to your admin workspace with your mobile number.'}
      </p>
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault();
          void (sent ? verify() : send());
        }}
      >
        {!sent && (
          <label>
            Mobile number
            <span className="admin-login-field">
              <Icon name="phoneRecovery" size={17} />
              <input
                ref={phoneInput}
                className="form-input"
                autoComplete="tel"
                type="tel"
                placeholder="10-digit mobile number"
                required
                pattern="(\+[1-9][0-9]{7,14}|[6-9][0-9]{9})"
                value={phone}
                readOnly={busy}
                onChange={(event) => {
                  setPhone(event.target.value.replace(/[^+0-9]/g, '').slice(0, 16));
                  setError('');
                }}
              />
            </span>
          </label>
        )}
        {sent && (
          <VerificationCode
            label="Verification code"
            value={code}
            busy={busy}
            invalid={Boolean(error)}
            onChange={(value) => {
              setCode(value);
              setError('');
            }}
          />
        )}
        {development && <p className="admin-login-notice">Test code supplied by the local server.</p>}
        {error && <AdminLoginAlert>{error}</AdminLoginAlert>}
        {configFailed && (
          <AdminLoginAlert>
            Sign-in is temporarily unavailable. Try again to reconnect.
          </AdminLoginAlert>
        )}
        <div className="admin-login-recaptcha" ref={recaptcha} />
        {configFailed ? (
          <AdminLoginButton
            onClick={() => {
              setConfigFailed(false);
              setConfigRevision((value) => value + 1);
            }}
          >
            Try again
          </AdminLoginButton>
        ) : (
          <AdminLoginButton
            working={firebase === undefined || action === 'verify' || (action === 'send' && !sent)}
            disabled={busy || (sent && code.length !== 6)}
          >
            {firebase === undefined
              ? 'Connecting…'
              : !sent && action === 'send'
                ? 'Sending code…'
                : action === 'verify'
                  ? 'Verifying…'
                  : sent
                    ? 'Verify and sign in'
                    : 'Send code'}
          </AdminLoginButton>
        )}
        {sent && (
          <div className="admin-login-actions">
            <AdminLoginButton secondary disabled={busy} onClick={resetNumber}>
              Use another number
            </AdminLoginButton>
            <AdminLoginButton
              secondary
              working={action === 'send'}
              disabled={busy}
              onClick={() => void send()}
            >
              {action === 'send' ? 'Sending…' : 'Resend code'}
            </AdminLoginButton>
          </div>
        )}
      </form>
    </div>
  );
}

export function StaffCodeStep({
  profile,
  onVerified,
  onSignOut,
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
        '/api/session',
        'POST',
        { action: 'staff-code-request' },
      );
      if (result.verified) onVerified(await api<Profile>('/api/session'));
      else {
        setCode('');
        setNotice(`A new code was sent to ${result.maskedEmail ?? check.maskedEmail}.`);
      }
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not send the email code. Try again.',
      );
    } finally {
      setAction(null);
    }
  }

  return (
    <div key={sent ? 'email-code' : 'email-start'} className="admin-login-step">
      <p className="admin-login-step-label">Staff verification</p>
      <h1 id="admin-login-title">{sent ? 'Enter your email code' : 'Check your email'}</h1>
      <p>
        {check.hasEmail
          ? sent
            ? 'Enter the 6-digit code to finish signing in.'
            : `Send a verification code to ${check.maskedEmail} to continue.`
          : 'There is no email address on this account. Ask a Super Admin to add one, then sign in again.'}
      </p>
      <form
        className="stack"
        onSubmit={async (event) => {
          event.preventDefault();
          if (busy) return;
          if (!sent) return send();
          if (!/^[0-9]{6}$/.test(code)) return;
          setAction('verify');
          setError('');
          try {
            onVerified(
              await api<Profile>('/api/session', 'POST', { action: 'staff-code-verify', code }),
            );
          } catch (cause) {
            setError(
              cause instanceof Error
                ? cause.message
                : 'Could not verify the email code. Try again.',
            );
          } finally {
            setAction(null);
          }
        }}
      >
        {notice && (
          <p className="admin-login-notice" role="status">
            {notice}
          </p>
        )}
        {sent && (
          <VerificationCode
            label="Email code"
            value={code}
            busy={busy}
            invalid={Boolean(error)}
            onChange={(value) => {
              setCode(value);
              setError('');
            }}
          />
        )}
        {error && <AdminLoginAlert>{error}</AdminLoginAlert>}
        {check.hasEmail && (
          <AdminLoginButton
            working={action === 'verify' || (action === 'send' && !sent)}
            disabled={busy || (sent && code.length !== 6)}
          >
            {action === 'verify'
              ? 'Verifying…'
              : !sent && action === 'send'
                ? 'Sending email…'
                : sent
                  ? 'Verify and continue'
                  : 'Email me a code'}
          </AdminLoginButton>
        )}
        <div className="admin-login-actions">
          {sent && (
            <AdminLoginButton
              secondary
              working={action === 'send'}
              disabled={busy}
              onClick={() => void send()}
            >
              {action === 'send' ? 'Sending…' : 'Resend code'}
            </AdminLoginButton>
          )}
          <AdminLoginButton
            secondary
            working={action === 'sign-out'}
            disabled={busy}
            onClick={async () => {
              setAction('sign-out');
              try {
                await onSignOut();
              } finally {
                setAction(null);
              }
            }}
          >
            {action === 'sign-out' ? 'Signing out…' : 'Sign out'}
          </AdminLoginButton>
        </div>
      </form>
    </div>
  );
}
