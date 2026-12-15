import { MigrationInterface, QueryRunner } from 'typeorm';

export class EventCertificatesAndSelectedMembers1729118400053 implements MigrationInterface {
  name = 'EventCertificatesAndSelectedMembers1729118400053';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE community_events
        ADD COLUMN IF NOT EXISTS enrollment_mode VARCHAR(24) NOT NULL DEFAULT 'OPEN'
          CHECK (enrollment_mode IN ('OPEN', 'SELECTED_MEMBERS')),
        ADD COLUMN IF NOT EXISTS cohort_label VARCHAR(120),
        ADD COLUMN IF NOT EXISTS issues_certificate BOOLEAN NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS certificate_has_marks BOOLEAN NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS certificate_signatory_name VARCHAR(120),
        ADD COLUMN IF NOT EXISTS certificate_signatory_title VARCHAR(120),
        ADD COLUMN IF NOT EXISTS certificate_signature_png BYTEA
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS community_event_invitees (
        organization_id UUID NOT NULL,
        event_id UUID NOT NULL,
        membership_id UUID NOT NULL,
        invited_by UUID NOT NULL REFERENCES users(id),
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        PRIMARY KEY (event_id, membership_id),
        FOREIGN KEY (organization_id, event_id)
          REFERENCES community_events(organization_id, id) ON DELETE CASCADE,
        FOREIGN KEY (organization_id, membership_id)
          REFERENCES organization_memberships(organization_id, id) ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_event_invitees_member
        ON community_event_invitees (organization_id, membership_id, event_id)
    `);

    await queryRunner.query(`
      ALTER TABLE community_event_attendance
        ADD COLUMN IF NOT EXISTS certificate_mark VARCHAR(40),
        ADD COLUMN IF NOT EXISTS certificate_code VARCHAR(32)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE community_event_attendance
        DROP COLUMN IF EXISTS certificate_code,
        DROP COLUMN IF EXISTS certificate_mark
    `);
    await queryRunner.query(`DROP TABLE IF EXISTS community_event_invitees`);
    await queryRunner.query(`
      ALTER TABLE community_events
        DROP COLUMN IF EXISTS certificate_signature_png,
        DROP COLUMN IF EXISTS certificate_signatory_title,
        DROP COLUMN IF EXISTS certificate_signatory_name,
        DROP COLUMN IF EXISTS certificate_has_marks,
        DROP COLUMN IF EXISTS issues_certificate,
        DROP COLUMN IF EXISTS cohort_label,
        DROP COLUMN IF EXISTS enrollment_mode
    `);
  }
}
