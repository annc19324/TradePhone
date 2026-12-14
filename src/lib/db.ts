import { Pool, type QueryResult, type QueryResultRow } from "pg";
import { hashPassword, verifyPassword } from "./password";

declare global {
  var __tradePhonePool: Pool | undefined;
  var __tradePhoneInitPromise: Promise<void> | undefined;
}

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not configured.");
  }

  return new Pool({
    connectionString,
    ssl: connectionString.includes("localhost")
      ? false
      : { rejectUnauthorized: false },
    max: process.env.VERCEL ? 5 : 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000,
  });
}

export function getPool(): Pool {
  if (!globalThis.__tradePhonePool) {
    globalThis.__tradePhonePool = createPool();
  }
  return globalThis.__tradePhonePool;
}

async function runSchemaInit(): Promise<void> {
  const pool = getPool();

  await pool.query(`CREATE EXTENSION IF NOT EXISTS pgcrypto;`);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username VARCHAR(50) UNIQUE,
      full_name VARCHAR(120) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      phone VARCHAR(20) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS uploaded_images (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      mime_type VARCHAR(100) NOT NULL,
      size_bytes INTEGER NOT NULL,
      data BYTEA NOT NULL,
      uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS phones (
      id SERIAL PRIMARY KEY,
      title VARCHAR(200) NOT NULL,
      brand VARCHAR(80) NOT NULL,
      price BIGINT NOT NULL,
      trade_type VARCHAR(30) NOT NULL DEFAULT 'both' CHECK (trade_type IN ('sell', 'trade', 'both')),
      trade_note VARCHAR(255),
      condition VARCHAR(80) NOT NULL DEFAULT 'Likenew 99%',
      storage VARCHAR(60),
      ram VARCHAR(60),
      color VARCHAR(80),
      battery_health VARCHAR(60),
      warranty VARCHAR(120),
      accessories VARCHAR(200),
      description TEXT,
      status VARCHAR(30) NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'reserved', 'sold')),
      featured BOOLEAN NOT NULL DEFAULT FALSE,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS phone_images (
      id SERIAL PRIMARY KEY,
      phone_id INTEGER NOT NULL REFERENCES phones(id) ON DELETE CASCADE,
      image_id UUID NOT NULL REFERENCES uploaded_images(id) ON DELETE CASCADE,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_cover BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS conversations (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      phone_id INTEGER REFERENCES phones(id) ON DELETE SET NULL,
      subject VARCHAR(200),
      last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS messages (
      id SERIAL PRIMARY KEY,
      conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
      sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      content TEXT NOT NULL DEFAULT '',
      image_id UUID REFERENCES uploaded_images(id) ON DELETE SET NULL,
      is_read BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_phones_status_created ON phones (status, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_phones_brand ON phones (brand);
    CREATE INDEX IF NOT EXISTS idx_phone_images_phone_id ON phone_images (phone_id, sort_order);
    CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON conversations (user_id, last_message_at DESC);
    CREATE INDEX IF NOT EXISTS idx_conversations_last_msg ON conversations (last_message_at DESC);
    CREATE INDEX IF NOT EXISTS idx_messages_conv_created ON messages (conversation_id, created_at ASC);
    CREATE INDEX IF NOT EXISTS idx_messages_unread ON messages (conversation_id, is_read);
  `);

  await ensureAdminAccount(pool);
}

export async function ensureAdminAccount(pool: Pool): Promise<void> {
  const adminUsername = (process.env.ADMIN_USERNAME || "").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "";
  if (!adminUsername || !adminPassword) {
    return;
  }

  const adminFullName = process.env.ADMIN_FULL_NAME || "Admin TradePhone";
  const adminEmail = (
    process.env.ADMIN_EMAIL || `${adminUsername}@tradephone.vn`
  ).toLowerCase();
  const adminPhone = process.env.ADMIN_PHONE || "0900000000";

  const existing = await pool.query<{ id: number; password_hash: string }>(
    `SELECT id, password_hash FROM users WHERE LOWER(username) = $1 LIMIT 1`,
    [adminUsername]
  );

  if (existing.rows.length === 0) {
    const hash = hashPassword(adminPassword);
    await pool.query(
      `INSERT INTO users (username, full_name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, $5, 'admin')
       ON CONFLICT DO NOTHING`,
      [adminUsername, adminFullName, adminEmail, adminPhone, hash]
    );
  } else {
    const row = existing.rows[0];
    if (!verifyPassword(adminPassword, row.password_hash)) {
      const hash = hashPassword(adminPassword);
      await pool.query(
        `UPDATE users SET password_hash = $1, role = 'admin' WHERE id = $2`,
        [hash, row.id]
      );
    }
  }
}

export async function ensureDatabaseReady(): Promise<void> {
  if (!globalThis.__tradePhoneInitPromise) {
    globalThis.__tradePhoneInitPromise = runSchemaInit().catch((err) => {
      globalThis.__tradePhoneInitPromise = undefined;
      throw err;
    });
  }
  await globalThis.__tradePhoneInitPromise;
}

export async function dbQuery<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  await ensureDatabaseReady();
  return getPool().query<T>(text, params);
}
