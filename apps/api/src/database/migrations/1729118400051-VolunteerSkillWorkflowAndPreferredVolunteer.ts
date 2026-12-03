import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Adds volunteer active-skill toggle (`volunteer_skills.is_active`) and optional
 * member-selected preferred volunteer (`service_requests.preferred_volunteer_membership_id`).
 */
export class VolunteerSkillWorkflowAndPreferredVolunteer1729118400051
  implements MigrationInterface
{
  async up(q: QueryRunner): Promise<void> {
    await q.query(`
      ALTER TABLE volunteer_skills
        ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;
    `);
    await q.query(`
      ALTER TABLE service_requests
        ADD COLUMN IF NOT EXISTS preferred_volunteer_membership_id UUID NULL
        REFERENCES organization_memberships(id) ON DELETE SET NULL;
    `);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`
      ALTER TABLE service_requests
        DROP COLUMN IF EXISTS preferred_volunteer_membership_id;
    `);
    await q.query(`
      ALTER TABLE volunteer_skills
        DROP COLUMN IF EXISTS is_active;
    `);
  }
}
