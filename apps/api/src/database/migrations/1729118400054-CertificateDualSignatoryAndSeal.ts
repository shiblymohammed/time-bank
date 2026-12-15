import { MigrationInterface, QueryRunner } from 'typeorm';

export class CertificateDualSignatoryAndSeal1729118400054 implements MigrationInterface {
  name = 'CertificateDualSignatoryAndSeal1729118400054';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE community_events
        ADD COLUMN IF NOT EXISTS certificate_secondary_signatory_name VARCHAR(120),
        ADD COLUMN IF NOT EXISTS certificate_secondary_signatory_title VARCHAR(120),
        ADD COLUMN IF NOT EXISTS certificate_secondary_signature_png BYTEA,
        ADD COLUMN IF NOT EXISTS certificate_seal_png BYTEA
    `);

    await queryRunner.query(`
      ALTER TABLE loyalty_ledger
        ADD COLUMN IF NOT EXISTS certificate_code VARCHAR(32)
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_loyalty_ledger_certificate_code
        ON loyalty_ledger (certificate_code)
        WHERE certificate_code IS NOT NULL
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_event_attendance_certificate_code
        ON community_event_attendance (certificate_code)
        WHERE certificate_code IS NOT NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS idx_event_attendance_certificate_code`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_loyalty_ledger_certificate_code`);
    await queryRunner.query(`
      ALTER TABLE loyalty_ledger
        DROP COLUMN IF EXISTS certificate_code
    `);
    await queryRunner.query(`
      ALTER TABLE community_events
        DROP COLUMN IF EXISTS certificate_seal_png,
        DROP COLUMN IF EXISTS certificate_secondary_signature_png,
        DROP COLUMN IF EXISTS certificate_secondary_signatory_title,
        DROP COLUMN IF EXISTS certificate_secondary_signatory_name
    `);
  }
}
