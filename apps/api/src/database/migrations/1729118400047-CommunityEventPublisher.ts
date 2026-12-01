import { MigrationInterface, QueryRunner } from 'typeorm';

export class CommunityEventPublisher1729118400047 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE community_events
        ADD COLUMN published_by_user_id uuid REFERENCES users(id),
        ALTER COLUMN organizer_id DROP NOT NULL;
      UPDATE community_events e SET published_by_user_id = m.user_id
        FROM organization_memberships m
        WHERE m.id = e.organizer_id AND m.organization_id = e.organization_id;
      ALTER TABLE community_events ALTER COLUMN published_by_user_id SET NOT NULL;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE community_events
        ALTER COLUMN organizer_id SET NOT NULL,
        DROP COLUMN published_by_user_id;
    `);
  }
}
