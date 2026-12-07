'use client';

import { useEffect, useRef, useState } from 'react';
import type { Action } from '@/lib/admin-types';
import { label } from '@/lib/admin-labels';
import { ApiError } from '@/lib/api';

export function ActionDialog({
  action,
  onClose,
  onSaved,
  onExpired,
  setPending,
}: {
  action: Action;
  onClose: () => void;
  onSaved: (result: unknown) => void;
  onExpired: () => void;
  setPending: (value: boolean) => void;
}) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const inFlight = useRef(false);
  const [confirmation, setConfirmation] = useState<Record<string, string> | null>(null);
  const confirmationHeading = useRef<HTMLElement>(null);

  useEffect(() => {
    (confirmation ? confirmationHeading : title).current?.focus();
  }, [confirmation]);

  return (
    <div className="modal-backdrop">
      <section
        className="modal-content"
        role="dialog"
        aria-modal="true"
        aria-labelledby="action-title"
        onKeyDown={(event) => {
          if (event.key === 'Escape' && !busy) onClose();
        }}
      >
        <h2 id="action-title" tabIndex={-1} ref={title}>
          {action.title}
        </h2>
        {action.description && <p>{action.description}</p>}
        <form
          className="stack"
          aria-busy={busy}
          onSubmit={async (event) => {
            event.preventDefault();
            if (inFlight.current) return;
            const values = Object.fromEntries(
              new FormData(event.currentTarget).entries(),
            ) as Record<string, string>;
            if (action.confirmation && !confirmation) {
              setConfirmation(values);
              setError('');
              return;
            }
            inFlight.current = true;
            setBusy(true);
            setPending(true);
            setError('');
            try {
              const result = await action.submit(confirmation ?? values);
              onSaved(result);
            } catch (cause) {
              if (cause instanceof ApiError && cause.status === 401) onExpired();
              else if (cause instanceof ApiError && cause.status === 409)
                setError('This record changed while you were working. ' + cause.message);
              else setError(cause instanceof Error ? cause.message : 'Unable to save');
            } finally {
              inFlight.current = false;
              setBusy(false);
              setPending(false);
            }
          }}
        >
          <fieldset
            disabled={busy}
            className="stack"
            style={confirmation ? { display: 'none' } : undefined}
          >
            {action.fields.map((field) => (
              <label key={field.key}>
                {field.label}
                {field.optional && field.type !== 'checkbox' && (
                  <span className="optional"> · Optional</span>
                )}
                {field.type === 'checkbox' ? (
                  <input
                    type="checkbox"
                    name={field.key}
                    required={!field.optional}
                    defaultChecked={field.value === 'true'}
                  />
                ) : field.type === 'textarea' ? (
                  <textarea
                    name={field.key}
                    className="form-input"
                    rows={4}
                    required={!field.optional}
                    defaultValue={field.value ?? ''}
                    minLength={field.minLength}
                    maxLength={field.maxLength}
                  />
                ) : field.options || field.choices ? (
                  <select
                    name={field.key}
                    className="form-input"
                    defaultValue={field.value ?? field.choices?.[0]?.value ?? field.options?.[0]}
                    required={!field.optional}
                  >
                    {field.choices
                      ? field.choices.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))
                      : field.options?.map((value) => (
                          <option key={value} value={value}>
                            {label(value)}
                          </option>
                        ))}
                  </select>
                ) : (
                  <input
                    name={field.key}
                    className="form-input"
                    type={field.type ?? 'text'}
                    readOnly={field.readOnly}
                    required={!field.optional}
                    defaultValue={field.value ?? ''}
                    pattern={field.pattern}
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    minLength={field.minLength}
                    maxLength={field.maxLength}
                  />
                )}
              </label>
            ))}
          </fieldset>
          {confirmation && (
            <div role="status">
              <strong tabIndex={-1} ref={confirmationHeading}>
                {confirmation.newPhone ? 'Confirm phone number change' : 'Confirm role revocation'}
              </strong>
              <p>{action.confirmation}</p>
              {confirmation.member && confirmation.newPhone && (
                <p>
                  Member {confirmation.member} · New number {confirmation.newPhone}
                </p>
              )}
            </div>
          )}
          {busy && <p role="status">Saving…</p>}
          {error && (
            <p role="alert" className="error-message">
              {error}
            </p>
          )}
          <div className="action-row">
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={onClose}>
              Cancel
            </button>
            {confirmation && (
              <button
                type="button"
                className="btn btn-secondary"
                disabled={busy}
                onClick={() => setConfirmation(null)}
              >
                Edit details
              </button>
            )}
            <button className="btn btn-primary" disabled={busy}>
              {busy
                ? 'Saving…'
                : action.confirmation && !confirmation
                  ? 'Review change'
                  : (action.submitLabel ?? 'Save')}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
