import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * An optional storefront/logo photo for a local partner merchant shop.
 *
 * Stored as a server-re-encoded JPEG (EXIF/GPS stripped) in its own table so
 * merchant & offer list queries never load image bytes. `version` rotates on
 * every upload so clients can safely cache by version.
 */
export class MerchantShopPhotos1729118400049 implements MigrationInterface {
  async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE TABLE merchant_shop_photos (
        merchant_id uuid PRIMARY KEY REFERENCES organization_merchants(id) ON DELETE CASCADE,
        jpeg bytea NOT NULL CHECK (octet_length(jpeg) BETWEEN 1 AND 5242880),
        sha256 char(64) NOT NULL,
        version uuid NOT NULL DEFAULT gen_random_uuid(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
    `);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query('DROP TABLE merchant_shop_photos');
  }
}
