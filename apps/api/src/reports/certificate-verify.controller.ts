import { BadRequestException, Controller, Get, Header, NotFoundException, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { DataSource } from 'typeorm';

const CODE_RE = /^KTB-(?:EVT|MLS)-\d{4}-[A-F0-9]{6,10}$/i;

/**
 * Public anti-forgery verification endpoint embedded as a QR code on every Event and Milestone
 * certificate. Returns only non-PII verification facts (never phone numbers or addresses).
 */
@ApiTags('Certificates')
@Controller('certificates')
export class CertificateVerifyController {
  constructor(private readonly db: DataSource) {}

  @Get('verify/:code')
  @Header('Cache-Control', 'public, max-age=60')
  async verify(@Param('code') rawCode: string) {
    const code = rawCode.trim().toUpperCase();
    if (!CODE_RE.test(code)) {
      throw new BadRequestException('Invalid certificate code format');
    }

    if (code.startsWith('KTB-EVT-')) {
      const [row] = await this.db.query(
        `SELECT a.certificate_code, a.certificate_mark, a.attended_minutes, a.confirmed_at,
          e.title, e.venue, e.starts_at, e.cohort_label, e.certificate_has_marks,
          o.name AS organization_name,
          m.membership_number,
          COALESCE(NULLIF(u.full_name,''),'Community Participant') AS participant_name
         FROM community_event_attendance a
         JOIN community_events e ON e.organization_id=a.organization_id AND e.id=a.event_id
         JOIN organizations o ON o.id=e.organization_id
         JOIN organization_memberships m ON m.organization_id=a.organization_id AND m.id=a.membership_id
         JOIN users u ON u.id=m.user_id
         WHERE a.certificate_code=$1 AND a.confirmed_at IS NOT NULL AND e.issues_certificate=true`,
        [code],
      );
      if (!row) throw new NotFoundException('Certificate not found');
      return {
        valid: true,
        type: 'EVENT' as const,
        certificateCode: row.certificate_code,
        organizationName: row.organization_name,
        participantName: row.participant_name,
        membershipNumber: row.membership_number ?? null,
        title: row.title,
        venue: row.venue,
        cohortLabel: row.cohort_label ?? null,
        date: row.starts_at,
        attendedMinutes: row.attended_minutes ?? null,
        mark: row.certificate_has_marks ? (row.certificate_mark ?? null) : null,
        issuedAt: row.confirmed_at,
      };
    }

    const [award] = await this.db.query(
      `SELECT l.certificate_code, l.details, l.created_at,
        o.name AS organization_name,
        m.membership_number,
        COALESCE(NULLIF(u.full_name,''),'Community Volunteer') AS participant_name
       FROM loyalty_ledger l
       JOIN organizations o ON o.id=l.organization_id
       JOIN users u ON u.id=l.user_id
       LEFT JOIN organization_memberships m ON m.organization_id=l.organization_id AND m.user_id=l.user_id
       WHERE l.certificate_code=$1 AND l.tx_type='MILESTONE_EARNED'`,
      [code],
    );
    if (!award) throw new NotFoundException('Certificate not found');
    return {
      valid: true,
      type: 'MILESTONE' as const,
      certificateCode: award.certificate_code,
      organizationName: award.organization_name,
      participantName: award.participant_name,
      membershipNumber: award.membership_number ?? null,
      title: award.details?.name ?? 'Volunteer Milestone',
      verifiedHours: Number(award.details?.minutes ?? 0) / 60,
      date: award.created_at,
      issuedAt: award.created_at,
    };
  }
}
