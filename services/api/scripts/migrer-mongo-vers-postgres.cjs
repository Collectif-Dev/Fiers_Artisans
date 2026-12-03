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

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function documentId(row, collectionName) {
  if (row._id == null) {
    throw new Error(`Document sans _id dans ${collectionName}.`);
  }
  return String(row._id);
}

function requiredUuid(value, collectionName, fieldName, row) {
  const normalized = value == null ? '' : String(value).trim();
  if (!UUID_PATTERN.test(normalized)) {
    const sourceId = row?._id == null ? 'inconnu' : String(row._id);
    throw new Error(
      `UUID invalide dans ${collectionName}.${fieldName} pour le document ${sourceId}.`,
    );
  }
  return normalized;
}

async function insertRow(client, query, values) {
  const result = await client.query(query, values);
  return result.rowCount || 0;
}

function asDate(value, fallback = new Date()) {
  const date = value ? new Date(value) : fallback;
  return Number.isNaN(date.getTime()) ? fallback : date;
}

function asJson(value) {
  return value == null ? null : JSON.stringify(value);
}

async function migrateNotifications(db, client) {
  const rows = await db.collection('notifications').find({}).toArray();
  let inserted = 0;
  for (const row of rows) {
    inserted += await insertRow(
      client,
      `INSERT INTO notifications
        (id, user_id, type, title, body, data, is_read, created_at, expire_at)
       VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9)
       ON CONFLICT (id) DO NOTHING
       RETURNING id`,
      [
        documentId(row, 'notifications'),
        requiredUuid(row.userId, 'notifications', 'userId', row),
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
  return {
    source: rows.length,
    inserted,
    ids: rows.map((row) => documentId(row, 'notifications')),
  };
}

async function migrateActivityLogs(db, client) {
  const rows = await db.collection('activity_logs').find({}).toArray();
  let inserted = 0;
  for (const row of rows) {
    inserted += await insertRow(
      client,
      `INSERT INTO activity_logs
        (id, actor_id, action, target_id, metadata, ip_address, user_agent, timestamp)
       VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8)
       ON CONFLICT (id) DO NOTHING
       RETURNING id`,
      [
        documentId(row, 'activity_logs'),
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
  return {
    source: rows.length,
    inserted,
    ids: rows.map((row) => documentId(row, 'activity_logs')),
  };
}

async function migratePortfolio(db, client) {
  const rows = await db.collection('portfolio_items').find({}).toArray();
  let inserted = 0;
  for (const row of rows) {
    inserted += await insertRow(
      client,
      `INSERT INTO portfolio_items
        (id, artisan_profile_id, title, description, price_fcfa, image_urls,
         image_objects, tags, metadata, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb,$8::jsonb,$9::jsonb,$10,$11)
       ON CONFLICT (id) DO NOTHING
       RETURNING id`,
      [
        documentId(row, 'portfolio_items'),
        requiredUuid(
          row.artisanProfileId,
          'portfolio_items',
          'artisanProfileId',
          row,
        ),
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
  return {
    source: rows.length,
    inserted,
    ids: rows.map((row) => documentId(row, 'portfolio_items')),
  };
}

async function migrateMedia(db, client) {
  const rows = await db.collection('media_files').find({}).toArray();
  let inserted = 0;
  for (const row of rows) {
    inserted += await insertRow(
      client,
      `INSERT INTO media_files
        (id, user_id, bucket, object_key, original_name, mime_type, size,
         thumbnail_key, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       ON CONFLICT (id) DO NOTHING
       RETURNING id`,
      [
        documentId(row, 'media_files'),
        requiredUuid(row.userId, 'media_files', 'userId', row),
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
  return {
    source: rows.length,
    inserted,
    ids: rows.map((row) => documentId(row, 'media_files')),
  };
}

async function verifyTargetIdentifiers(client, migrationResults) {
  const targetCounts = {};
  for (const [tableName, result] of Object.entries(migrationResults)) {
    const idsResult = await client.query(
      `SELECT COUNT(*)::int AS total
       FROM ${tableName}
       WHERE id = ANY($1::varchar[])`,
      [result.ids],
    );
    const present = Number(idsResult.rows[0].total);
    if (present !== result.source) {
      throw new Error(
        `Vérification ${tableName} invalide : ${present}/${result.source} identifiants source retrouvés.`,
      );
    }

    const totalResult = await client.query(
      `SELECT COUNT(*)::int AS total FROM ${tableName}`,
    );
    targetCounts[tableName] = Number(totalResult.rows[0].total);
  }
  return targetCounts;
}

async function main() {
  await mongoose.connect(mongoUri);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const db = mongoose.connection.db;
    const migrationResults = {
      notifications: await migrateNotifications(db, client),
      activity_logs: await migrateActivityLogs(db, client),
      portfolio_items: await migratePortfolio(db, client),
      media_files: await migrateMedia(db, client),
    };
    const targetCounts = await verifyTargetIdentifiers(
      client,
      migrationResults,
    );
    await client.query('COMMIT');
    const migrated = Object.fromEntries(
      Object.entries(migrationResults).map(([tableName, result]) => [
        tableName,
        {
          source: result.source,
          inserted: result.inserted,
          target: targetCounts[tableName],
        },
      ]),
    );
    console.log(JSON.stringify({ migrated }));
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
