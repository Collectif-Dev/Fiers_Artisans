import { MigrationInterface, QueryRunner } from 'typeorm';

/** Tables PostgreSQL pour remplacer les collections Mongo migrées par lot. */
export class CreatePersistedContentTables1763740000000 implements MigrationInterface {
  name = 'CreatePersistedContentTables1763740000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id VARCHAR(64) PRIMARY KEY,
        user_id UUID NOT NULL,
        type VARCHAR(80) NOT NULL,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        data JSONB,
        is_read BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        expire_at TIMESTAMPTZ
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS IDX_NOTIFICATIONS_USER_CREATED ON notifications(user_id, created_at DESC)`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS IDX_NOTIFICATIONS_USER_READ ON notifications(user_id, is_read)`,
    );

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS activity_logs (
        id VARCHAR(64) PRIMARY KEY,
        actor_id VARCHAR(64) NOT NULL,
        action VARCHAR(100) NOT NULL,
        target_id VARCHAR(64),
        metadata JSONB,
        ip_address VARCHAR(255),
        user_agent TEXT,
        timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS IDX_ACTIVITY_LOGS_ACTION_TIMESTAMP ON activity_logs(action, timestamp DESC)`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS IDX_ACTIVITY_LOGS_TARGET_TIMESTAMP ON activity_logs(target_id, timestamp DESC)`,
    );

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS portfolio_items (
        id VARCHAR(64) PRIMARY KEY,
        artisan_profile_id UUID NOT NULL,
        title VARCHAR(180) NOT NULL,
        description TEXT,
        price_fcfa INTEGER,
        image_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
        image_objects JSONB NOT NULL DEFAULT '[]'::jsonb,
        tags JSONB NOT NULL DEFAULT '[]'::jsonb,
        metadata JSONB,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS IDX_PORTFOLIO_ITEMS_ARTISAN_CREATED ON portfolio_items(artisan_profile_id, created_at DESC)`,
    );

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS media_files (
        id VARCHAR(64) PRIMARY KEY,
        user_id UUID NOT NULL,
        bucket VARCHAR(100) NOT NULL,
        object_key TEXT NOT NULL,
        original_name TEXT NOT NULL,
        mime_type VARCHAR(120) NOT NULL,
        size INTEGER NOT NULL,
        thumbnail_key TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT UQ_MEDIA_FILES_BUCKET_OBJECT UNIQUE(bucket, object_key)
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS IDX_MEDIA_FILES_USER_CREATED ON media_files(user_id, created_at DESC)`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS media_files');
    await queryRunner.query('DROP TABLE IF EXISTS portfolio_items');
    await queryRunner.query('DROP TABLE IF EXISTS activity_logs');
    await queryRunner.query('DROP TABLE IF EXISTS notifications');
  }
}
