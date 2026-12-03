import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Optional cover photo for a service/skill in the Service Catalogue.
 *
 * Stored as a server-re-encoded JPEG (EXIF/GPS stripped) in its own table so
 * catalogue list queries never load image bytes. `version` rotates on upload
 * for safe client caching.
 */
export class GlobalServicePhotos1729118400050 implements MigrationInterface {
  async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE TABLE global_service_photos (
        global_service_id uuid PRIMARY KEY REFERENCES global_service_definitions(id) ON DELETE CASCADE,
        jpeg bytea NOT NULL CHECK (octet_length(jpeg) BETWEEN 1 AND 5242880),
        sha256 char(64) NOT NULL,
        version uuid NOT NULL DEFAULT gen_random_uuid(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
    `);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query('DROP TABLE global_service_photos');
  }
}
