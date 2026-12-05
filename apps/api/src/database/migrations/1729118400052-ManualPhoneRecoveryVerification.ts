import { MigrationInterface, QueryRunner } from 'typeorm';

export class ManualPhoneRecoveryVerification1729118400052 implements MigrationInterface {
  async up(q: QueryRunner): Promise<void> {
    await q.query(`
      ALTER TABLE phone_recovery_cases DROP CONSTRAINT phone_recovery_cases_document_result_check,
      ADD CONSTRAINT phone_recovery_cases_document_result_check
        CHECK (document_result IN ('MATCHED', 'DIFFERENT', 'NONE_ON_RECORD', 'MANUALLY_VERIFIED'))
    `);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`
      UPDATE phone_recovery_cases SET document_result = 'NONE_ON_RECORD'
      WHERE document_result = 'MANUALLY_VERIFIED'
    `);
    await q.query(`
      ALTER TABLE phone_recovery_cases DROP CONSTRAINT phone_recovery_cases_document_result_check,
      ADD CONSTRAINT phone_recovery_cases_document_result_check
        CHECK (document_result IN ('MATCHED', 'DIFFERENT', 'NONE_ON_RECORD'))
    `);
  }
}
