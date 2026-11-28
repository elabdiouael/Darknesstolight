import { neon, NeonQueryFunction } from "@neondatabase/serverless";

let cachedSql: NeonQueryFunction<false, false> | null = null;
let schemaReady: Promise<void> | null = null;

export function getSql(): NeonQueryFunction<false, false> {
  if (!cachedSql) {
    const raw = process.env.DATABASE_URL?.trim();
    if (!raw) {
      throw new Error("DATABASE_URL environment variable is not set");
    }
    cachedSql = neon(raw);
  }
  return cachedSql;
}

export async function getDb(): Promise<NeonQueryFunction<false, false>> {
  const sql = getSql();
  if (!schemaReady) {
    schemaReady = initSchema(sql).catch((err) => {
      schemaReady = null;
      throw err;
    });
  }
  await schemaReady;
  return sql;
}

async function initSchema(sql: NeonQueryFunction<false, false>): Promise<void> {
  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id BIGSERIAL PRIMARY KEY,
      username VARCHAR(255) NOT NULL UNIQUE,
      email VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255),
      nour_points INTEGER DEFAULT 0,
      current_streak INTEGER DEFAULT 0,
      last_read_date TIMESTAMP,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS khatmas (
      id BIGSERIAL PRIMARY KEY,
      user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title VARCHAR(255),
      template VARCHAR(255),
      target_days INTEGER,
      current_surah INTEGER NOT NULL DEFAULT 1,
      current_ayah INTEGER NOT NULL DEFAULT 1,
      is_completed BOOLEAN DEFAULT FALSE,
      invite_code VARCHAR(255) UNIQUE,
      last_read_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
      started_at TIMESTAMP DEFAULT NOW(),
      last_read_at TIMESTAMP DEFAULT NOW()
    )
  `;

  await Promise.all([
    sql`
      CREATE TABLE IF NOT EXISTS khatma_members (
        khatma_id BIGINT NOT NULL REFERENCES khatmas(id) ON DELETE CASCADE,
        user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        PRIMARY KEY (khatma_id, user_id)
      )
    `,
    sql`
      CREATE TABLE IF NOT EXISTS khatma_activity (
        id BIGSERIAL PRIMARY KEY,
        khatma_id BIGINT NOT NULL REFERENCES khatmas(id) ON DELETE CASCADE,
        user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type VARCHAR(255) NOT NULL,
        surah INTEGER,
        ayah INTEGER,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `,
    sql`
      CREATE TABLE IF NOT EXISTS hifd_plans (
        id BIGSERIAL PRIMARY KEY,
        user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        method VARCHAR(255) DEFAULT 'SM2',
        preset VARCHAR(255) DEFAULT 'BALANCED',
        daily_new INTEGER DEFAULT 3,
        daily_review INTEGER DEFAULT 25,
        interval_factor REAL DEFAULT 1.0,
        max_interval INTEGER DEFAULT 60,
        pass_threshold INTEGER DEFAULT 85,
        manzil_days INTEGER DEFAULT 7,
        recent_days INTEGER DEFAULT 7,
        hint_words INTEGER DEFAULT 1
      )
    `,
    sql`
      CREATE TABLE IF NOT EXISTS hifd_records (
        id BIGSERIAL PRIMARY KEY,
        user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        surah_number INTEGER NOT NULL,
        ayah_number INTEGER NOT NULL,
        repetitions INTEGER DEFAULT 0,
        ease_factor REAL DEFAULT 2.5,
        interval_days INTEGER DEFAULT 0,
        next_review_date DATE NOT NULL,
        memorized_at DATE,
        last_reviewed_at DATE,
        last_score INTEGER,
        best_score INTEGER,
        attempts INTEGER DEFAULT 0,
        UNIQUE (user_id, surah_number, ayah_number)
      )
    `,
    sql`
      CREATE TABLE IF NOT EXISTS khawatir (
        id BIGSERIAL PRIMARY KEY,
        user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        surah_number INTEGER NOT NULL,
        ayah_number INTEGER NOT NULL,
        content TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `,
    sql`
      CREATE TABLE IF NOT EXISTS duo_khatma_rooms (
        id BIGSERIAL PRIMARY KEY,
        room_code VARCHAR(255) NOT NULL UNIQUE,
        creator_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        partner_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
        current_surah INTEGER DEFAULT 1,
        current_ayah INTEGER DEFAULT 1,
        last_read_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
        is_completed BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT NOW(),
        last_read_at TIMESTAMP DEFAULT NOW()
      )
    `,
  ]);
}

export function toIso(v: unknown): string {
  if (!v) return new Date().toISOString();
  if (v instanceof Date) return v.toISOString();
  return String(v);
}

export function toDateStr(v: unknown): string | null {
  if (!v) return null;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v).slice(0, 10);
}

export function todayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysStr(baseYmd: string, days: number): string {
  const d = new Date(`${baseYmd}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
