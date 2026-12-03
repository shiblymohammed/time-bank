import { MigrationInterface, QueryRunner } from 'typeorm';

export class ShopRewardClaims1729118400048 implements MigrationInterface {
  async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE TABLE merchant_shop_visits (
        id UUID PRIMARY KEY,
        merchant_id UUID NOT NULL REFERENCES organization_merchants(id),
        user_id UUID NOT NULL REFERENCES users(id),
        visited_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      CREATE INDEX idx_shop_visits_recent ON merchant_shop_visits(merchant_id, visited_at DESC);
      ALTER TABLE loyalty_redemptions ADD COLUMN visit_id UUID REFERENCES merchant_shop_visits(id);
      CREATE INDEX idx_shop_claims_pending ON loyalty_redemptions(merchant_id, expires_at)
        WHERE visit_id IS NOT NULL AND status='PENDING';
    `);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`
      DO $$ BEGIN
        IF EXISTS (SELECT 1 FROM merchant_shop_visits) THEN
          RAISE EXCEPTION 'Shop visits exist; preserve their history before reverting';
        END IF;
      END $$;
      ALTER TABLE loyalty_redemptions DROP COLUMN visit_id;
      DROP TABLE merchant_shop_visits;
    `);
  }
}
