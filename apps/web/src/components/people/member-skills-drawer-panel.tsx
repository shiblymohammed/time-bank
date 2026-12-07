'use client';

import { useEffect, useState } from 'react';
import { ApiError, backend } from '@/lib/api';
import { Icon } from '@/components/shared/icons';

type VolunteerSkillRecord = {
  id: string;
  skillCode: string;
  status: string;
  isActive?: boolean;
  verificationNotes?: string | null;
};

const humanSkill = (code: string) =>
  code
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

export function MemberSkillsDrawerPanel({
  organizationId,
  membershipId,
  isSelf,
  revision,
  onChanged,
  onExpired,
}: {
  organizationId: string;
  membershipId: string;
  isSelf: boolean;
  revision: number;
  onChanged: () => void;
  onExpired: () => void;
}) {
  const [skills, setSkills] = useState<VolunteerSkillRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [localRev, setLocalRev] = useState(0);
  const [newCode, setNewCode] = useState('');
  const [newDecision, setNewDecision] = useState<'VERIFIED' | 'REJECTED'>('VERIFIED');
  const [newNotes, setNewNotes] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    backend<VolunteerSkillRecord[]>(
      `/organizations/${organizationId}/volunteers/${membershipId}/skills`,
      'GET',
      undefined,
      controller.signal,
    )
      .then((rows) => {
        if (!controller.signal.aborted) setSkills(Array.isArray(rows) ? rows : []);
      })
      .catch((cause) => {
        if (controller.signal.aborted) return;
        if (cause instanceof ApiError && cause.status === 401) {
          onExpired();
          return;
        }
        setError(cause instanceof Error ? cause.message : 'Unable to load volunteer skills.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [organizationId, membershipId, revision, localRev, onExpired]);

  async function decide(skillCode: string, status: 'VERIFIED' | 'REJECTED', notes?: string) {
    if (busyCode || isSelf) return;
    setBusyCode(skillCode);
    setError('');
    setNotice('');
    try {
      await backend(`/organizations/${organizationId}/volunteers/skills/verify`, 'POST', {
        membershipId,
        skillCode,
        status,
        ...(notes?.trim() ? { verificationNotes: notes.trim() } : {}),
      });
      setNotice(
        status === 'VERIFIED'
          ? `Verified ${humanSkill(skillCode)}.`
          : `Marked ${humanSkill(skillCode)} as rejected.`,
      );
      setLocalRev((v) => v + 1);
      onChanged();
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        onExpired();
        return;
      }
      setError(cause instanceof Error ? cause.message : 'Could not update skill.');
    } finally {
      setBusyCode(null);
    }
  }

  const pendingSkills = skills.filter((s) => s.status === 'PENDING');
  const verifiedSkills = skills.filter((s) => s.status === 'VERIFIED');
  const otherSkills = skills.filter((s) => s.status !== 'PENDING' && s.status !== 'VERIFIED');

  return (
    <section className="drawer-section mbr-section-card">
      <div className="mbr-card-head">
        <div className="mbr-card-title">
          <span className="mbr-card-icon is-emerald" aria-hidden="true">
            <Icon name="check" size={16} />
          </span>
          <div>
            <h3>Volunteer Skills</h3>
            <p>Review submitted skills or verify a skill directly on this profile</p>
          </div>
        </div>
        <span className="sc-code-tag">{verifiedSkills.length} verified</span>
      </div>

      {error && (
        <p className="error-message" role="alert" style={{ margin: '0 0 12px' }}>
          {error}
        </p>
      )}
      {notice && (
        <p className="success-message" role="status" style={{ margin: '0 0 12px' }}>
          {notice}
        </p>
      )}

      {loading ? (
        <p className="help-text">Loading volunteer skills…</p>
      ) : skills.length === 0 ? (
        <div className="mbr-check-row">
          <span className="mbr-check-dot is-empty" aria-hidden="true">
            <Icon name="check" size={14} />
          </span>
          <div className="mbr-check-copy">
            <strong>No skills submitted yet</strong>
            <span>
              Skills submitted by this volunteer in the mobile app will appear here for 1-click verification.
            </span>
          </div>
        </div>
      ) : (
        <div className="mbr-checklist">
          {pendingSkills.map((skill) => (
            <div className="mbr-check-row" key={skill.id}>
              <span className="mbr-check-dot is-pending" aria-hidden="true">
                <Icon name="clock" size={14} />
              </span>
              <div className="mbr-check-copy">
                <div className="mbr-doc-title">
                  <strong>{humanSkill(skill.skillCode)}</strong>
                  <span className="sc-status-pill is-warn">
                    <i aria-hidden="true" /> Pending review
                  </span>
                </div>
                <span className="mono">{skill.skillCode}</span>
                {skill.verificationNotes && <span>“{skill.verificationNotes}”</span>}
              </div>
              {!isSelf && (
                <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    disabled={busyCode !== null}
                    onClick={() => void decide(skill.skillCode, 'VERIFIED')}
                  >
                    Verify
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary sc-deactivate-btn"
                    disabled={busyCode !== null}
                    onClick={() => void decide(skill.skillCode, 'REJECTED')}
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}

          {verifiedSkills.map((skill) => (
            <div className="mbr-check-row" key={skill.id}>
              <span className="mbr-check-dot is-done" aria-hidden="true">
                <Icon name="check" size={14} />
              </span>
              <div className="mbr-check-copy">
                <div className="mbr-doc-title">
                  <strong>{humanSkill(skill.skillCode)}</strong>
                  <span className="sc-status-pill is-active">
                    <i aria-hidden="true" /> {skill.isActive === false ? 'Verified · Paused' : 'Verified'}
                  </span>
                </div>
                <span className="mono">{skill.skillCode}</span>
              </div>
              {!isSelf && (
                <button
                  type="button"
                  className="btn btn-sm btn-secondary sc-deactivate-btn"
                  disabled={busyCode !== null}
                  onClick={() => void decide(skill.skillCode, 'REJECTED')}
                >
                  Revoke
                </button>
              )}
            </div>
          ))}

          {otherSkills.map((skill) => (
            <div className="mbr-check-row" key={skill.id}>
              <span className="mbr-check-dot is-empty" aria-hidden="true">
                <Icon name="close" size={14} />
              </span>
              <div className="mbr-check-copy">
                <div className="mbr-doc-title">
                  <strong>{humanSkill(skill.skillCode)}</strong>
                  <span className="sc-status-pill is-draft">
                    <i aria-hidden="true" /> {humanSkill(skill.status)}
                  </span>
                </div>
                <span className="mono">{skill.skillCode}</span>
              </div>
              {!isSelf && (
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  disabled={busyCode !== null}
                  onClick={() => void decide(skill.skillCode, 'VERIFIED')}
                >
                  Verify
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {!isSelf && (
        <form
          style={{
            marginTop: 14,
            paddingTop: 14,
            borderTop: '1px solid var(--admin-line)',
            display: 'grid',
            gap: 10,
          }}
          onSubmit={(event) => {
            event.preventDefault();
            const code = newCode.trim().toUpperCase().replace(/\s+/g, '_');
            if (!code) return;
            void decide(code, newDecision, newNotes).then(() => {
              setNewCode('');
              setNewNotes('');
            });
          }}
        >
          <strong style={{ fontSize: 13, color: 'var(--admin-ink)' }}>
            Verify or Update Skill Manually
          </strong>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 8 }}>
            <label className="cu-field-stack" style={{ margin: 0 }}>
              <span style={{ fontSize: 12 }}>Skill Code (e.g. FIRST_AID)</span>
              <input
                className="form-input"
                placeholder="e.g. FIRST_AID"
                value={newCode}
                onChange={(event) => setNewCode(event.target.value)}
                disabled={busyCode !== null}
              />
            </label>
            <label className="cu-field-stack" style={{ margin: 0 }}>
              <span style={{ fontSize: 12 }}>Decision</span>
              <select
                className="form-input"
                value={newDecision}
                onChange={(event) => setNewDecision(event.target.value as 'VERIFIED' | 'REJECTED')}
                disabled={busyCode !== null}
              >
                <option value="VERIFIED">VERIFIED</option>
                <option value="REJECTED">REJECTED</option>
              </select>
            </label>
            <label className="cu-field-stack" style={{ margin: 0, gridColumn: '1 / -1' }}>
              <span style={{ fontSize: 12 }}>Verification Notes</span>
              <input
                className="form-input"
                placeholder="Optional verification note or certificate reference"
                value={newNotes}
                onChange={(event) => setNewNotes(event.target.value)}
                disabled={busyCode !== null}
              />
            </label>
          </div>
          <div>
            <button
              type="submit"
              className="btn btn-sm btn-primary"
              disabled={busyCode !== null || !newCode.trim()}
            >
              Save Skill Review
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
