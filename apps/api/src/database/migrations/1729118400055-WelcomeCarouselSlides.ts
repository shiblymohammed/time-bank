import { MigrationInterface, QueryRunner } from 'typeorm';

export class WelcomeCarouselSlides1729118400055 implements MigrationInterface {
  name = 'WelcomeCarouselSlides1729118400055';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS welcome_carousel_slides (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        slide_key VARCHAR(64) UNIQUE,
        is_default BOOLEAN NOT NULL DEFAULT false,
        title VARCHAR(120) NOT NULL,
        description VARCHAR(500) NOT NULL,
        image_png BYTEA,
        image_version VARCHAR(32),
        is_visible BOOLEAN NOT NULL DEFAULT true,
        sort_order INTEGER NOT NULL DEFAULT 100,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_welcome_slides_order
        ON welcome_carousel_slides (is_visible, sort_order, created_at)
    `);

    await queryRunner.query(`
      INSERT INTO welcome_carousel_slides (slide_key, is_default, title, description, is_visible, sort_order)
      VALUES
        ('community_exchange', true, 'Community Exchange', 'Share your time and skills with neighbors. Lend a hand, earn time credits, and exchange help for free.', true, 1),
        ('share_skill', true, 'Share a Skill', 'Help a neighbor with something you know, from math tutoring to tending a garden.', true, 2),
        ('earn_credits', true, 'Earn Time Credits', 'When you lend a hand, the time you give becomes credits you can use later.', true, 3),
        ('ask_help', true, 'Ask for Help', 'Need a hand with an everyday task? Make a request and connect with a neighbor who can help.', true, 4),
        ('get_involved', true, 'Get Involved Locally', 'Discover ways to volunteer and give your time to causes close to home.', true, 5)
      ON CONFLICT (slide_key) DO NOTHING
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS welcome_carousel_slides`);
  }
}
