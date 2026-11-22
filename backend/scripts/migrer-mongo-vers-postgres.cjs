/*
 * Migration additive MongoDB -> PostgreSQL.
 *
 * Cette commande lit les quatre collections encore migrées et n'efface rien.
 * Elle doit être exécutée sur une copie de staging après une sauvegarde vérifiée,
 * jamais directement sur la production par un agent distant.
 *
 * Exemple :
 *   MIGRATION_CONFIRM=YES node scripts/migrer-mongo-vers-postgres.cjs
 */
const mongoose = require('mongoose');
const { Pool } = require('pg');

if (process.env.MIGRATION_CONFIRM !== 'YES') {
  throw new Error(
    'Migration refusée : définissez MIGRATION_CONFIRM=YES après validation de la sauvegarde et de la cible.',
  );
}

const mongoUri = process.env.DATABASE_MONGO_URL;
if (!mongoUri) {
  throw new Error('DATABASE_MONGO_URL est requis.');
}

const pool = new Pool({
  host: process.env.POSTGRES_HOST || 'localhost',
  port: Number(process.env.POSTGRES_PORT || 5432),
  user: process.env.POSTGRES_USER || 'fiers_artisans',
  password: process.env.POSTGRES_PASSWORD,
  database: process.env.POSTGRES_DB || 'fiers_artisans',
});

function asDate(value, fallback = new Date()) {
  const date = value ? new Date(value) : fallback;
  return Number.isNaN(date.getTime()) ? fallback : date;
}

function asJson(value) {
  return value == null ? null : JSON.stringify(value);
}

async function migrateNotifications(db, client) {
  const rows = await db.collection('notifications').find({}).toArray();
  for (const row of rows) {
    await client.query(
      `INSERT INTO notifications
        (id, user_id, type, title, body, data, is_read, created_at, expire_at)
       VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9)
       ON CONFLICT (id) DO NOTHING`,
      [
        String(row._id),
        String(row.userId),
        String(row.type || 'SYSTEM'),
        String(row.title || ''),
        String(row.body || ''),
        asJson(row.data),
        row.isRead === true,
        asDate(row.createdAt),
        row.expireAt ? asDate(row.expireAt) : null,
      ],
    );
  }
  return rows.length;
}

async function migrateActivityLogs(db, client) {
  const rows = await db.collection('activity_logs').find({}).toArray();
  for (const row of rows) {
    await client.query(
      `INSERT INTO activity_logs
        (id, actor_id, action, target_id, metadata, ip_address, user_agent, timestamp)
       VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8)
       ON CONFLICT (id) DO NOTHING`,
      [
        String(row._id),
        String(row.actorId || ''),
        String(row.action || 'UNKNOWN'),
        row.targetId ? String(row.targetId) : null,
        asJson(row.metadata),
        row.ipAddress ? String(row.ipAddress) : null,
        row.userAgent ? String(row.userAgent) : null,
        asDate(row.timestamp),
      ],
    );
  }
  return rows.length;
}

async function migratePortfolio(db, client) {
  const rows = await db.collection('portfolio_items').find({}).toArray();
  for (const row of rows) {
    await client.query(
      `INSERT INTO portfolio_items
        (id, artisan_profile_id, title, description, price_fcfa, image_urls,
         image_objects, tags, metadata, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb,$8::jsonb,$9::jsonb,$10,$11)
       ON CONFLICT (id) DO NOTHING`,
      [
        String(row._id),
        String(row.artisanProfileId),
        String(row.title || ''),
        row.description ? String(row.description) : null,
        Number.isFinite(row.priceFcfa) ? row.priceFcfa : null,
        asJson(Array.isArray(row.imageUrls) ? row.imageUrls : []),
        asJson(Array.isArray(row.imageObjects) ? row.imageObjects : []),
        asJson(Array.isArray(row.tags) ? row.tags : []),
        asJson(row.metadata),
        asDate(row.createdAt),
        asDate(row.updatedAt, asDate(row.createdAt)),
      ],
    );
  }
  return rows.length;
}

async function migrateMedia(db, client) {
  const rows = await db.collection('media_files').find({}).toArray();
  for (const row of rows) {
    await client.query(
      `INSERT INTO media_files
        (id, user_id, bucket, object_key, original_name, mime_type, size,
         thumbnail_key, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       ON CONFLICT (id) DO NOTHING`,
      [
        String(row._id),
        String(row.userId),
        String(row.bucket),
        String(row.objectKey),
        String(row.originalName || ''),
        String(row.mimeType || 'application/octet-stream'),
        Number(row.size || 0),
        row.thumbnailKey ? String(row.thumbnailKey) : null,
        asDate(row.createdAt),
        asDate(row.updatedAt, asDate(row.createdAt)),
      ],
    );
  }
  return rows.length;
}

async function main() {
  await mongoose.connect(mongoUri);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const db = mongoose.connection.db;
    const counts = {
      notifications: await migrateNotifications(db, client),
      activity_logs: await migrateActivityLogs(db, client),
      portfolio_items: await migratePortfolio(db, client),
      media_files: await migrateMedia(db, client),
    };
    await client.query('COMMIT');
    console.log(JSON.stringify({ migrated: counts }));
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error(`Migration failed: ${error.message}`);
  process.exitCode = 1;
});
