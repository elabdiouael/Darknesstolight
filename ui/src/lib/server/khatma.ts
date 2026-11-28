import crypto from "crypto";
import { ApiError, DbUser } from "./auth";
import { getDb, toIso } from "./db";
import { awardPointsAndCheckStreak } from "./gamification";

const TEMPLATES = new Set(["fajr", "ramadan", "usra", "sakina"]);
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomCode(): string {
  const bytes = crypto.randomBytes(6);
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += CODE_CHARS[bytes[i] % CODE_CHARS.length];
  }
  return out;
}

async function buildKhatmaDto(row: Record<string, unknown>, me: DbUser) {
  const sql = await getDb();
  const khatmaId = Number(row.id);
  const ownerId = Number(row.user_id);

  const memberRows = await sql`
    SELECT u.id, u.username
    FROM khatma_members km
    JOIN users u ON u.id = km.user_id
    WHERE km.khatma_id = ${khatmaId}
    ORDER BY u.username ASC
  `;

  const members = [
    { id: ownerId, username: String(row.owner_username), owner: true },
    ...memberRows.map((m) => ({
      id: Number(m.id),
      username: String(m.username),
      owner: false,
    })),
  ];

  return {
    id: khatmaId,
    title: row.title ? String(row.title) : "Khatma",
    template: row.template ? String(row.template) : "fajr",
    targetDays: row.target_days == null ? 30 : Number(row.target_days),
    currentSurah: Number(row.current_surah ?? 1),
    currentAyah: Number(row.current_ayah ?? 1),
    completed: Boolean(row.is_completed),
    inviteCode: row.invite_code ? String(row.invite_code) : null,
    owner: ownerId === me.id,
    members,
    lastReadBy: row.last_reader_username ? String(row.last_reader_username) : null,
    startedAt: toIso(row.started_at),
    lastReadAt: toIso(row.last_read_at),
  };
}

async function loadAccessibleRow(id: number, me: DbUser): Promise<Record<string, unknown>> {
  const sql = await getDb();
  const rows = await sql`
    SELECT k.*, ou.username AS owner_username, lu.username AS last_reader_username
    FROM khatmas k
    JOIN users ou ON ou.id = k.user_id
    LEFT JOIN users lu ON lu.id = k.last_read_by
    WHERE k.id = ${id}
    LIMIT 1
  `;
  if (rows.length === 0) {
    throw new ApiError(404, "Khatma introuvable");
  }
  const row = rows[0];
  if (Number(row.user_id) !== me.id) {
    const memberCheck = await sql`
      SELECT 1 FROM khatma_members WHERE khatma_id = ${id} AND user_id = ${me.id} LIMIT 1
    `;
    if (memberCheck.length === 0) {
      throw new ApiError(403, "Accès refusé");
    }
  }
  return row;
}

async function logActivity(khatmaId: number, userId: number, type: string, surah: number, ayah: number) {
  const sql = await getDb();
  await sql`
    INSERT INTO khatma_activity (khatma_id, user_id, type, surah, ayah)
    VALUES (${khatmaId}, ${userId}, ${type}, ${surah}, ${ayah})
  `;
}

export async function listMine(me: DbUser) {
  const sql = await getDb();
  const rows = await sql`
    SELECT DISTINCT k.*, ou.username AS owner_username, lu.username AS last_reader_username
    FROM khatmas k
    JOIN users ou ON ou.id = k.user_id
    LEFT JOIN users lu ON lu.id = k.last_read_by
    LEFT JOIN khatma_members km ON km.khatma_id = k.id
    WHERE k.user_id = ${me.id} OR km.user_id = ${me.id}
    ORDER BY k.last_read_at DESC NULLS LAST
  `;
  return Promise.all(rows.map((r) => buildKhatmaDto(r, me)));
}

export async function getKhatma(id: number, me: DbUser) {
  const row = await loadAccessibleRow(id, me);
  return buildKhatmaDto(row, me);
}

export async function createKhatma(
  req: { title?: string; template?: string; targetDays?: number },
  me: DbUser,
) {
  const template = req.template && TEMPLATES.has(req.template) ? req.template : "fajr";
  let title = !req.title || !req.title.trim() ? "Khatma" : req.title.trim();
  if (title.length > 60) title = title.slice(0, 60);
  const days = req.targetDays == null ? 30 : Math.max(1, Math.min(Math.trunc(Number(req.targetDays)), 365));

  const sql = await getDb();
  const inserted = await sql`
    INSERT INTO khatmas (user_id, title, template, target_days, current_surah, current_ayah, is_completed)
    VALUES (${me.id}, ${title}, ${template}, ${days}, 1, 1, FALSE)
    RETURNING id
  `;
  const id = Number(inserted[0].id);
  await logActivity(id, me.id, "CREATE", 1, 1);
  return getKhatma(id, me);
}

export async function checkpointKhatma(
  id: number,
  req: { surah: number; ayah: number; ayahsRead: number },
  me: DbUser,
) {
  await loadAccessibleRow(id, me);
  const surah = Number(req.surah);
  const ayah = Number(req.ayah);
  const ayahsRead = Math.max(0, Math.min(Number(req.ayahsRead ?? 0), 6236));

  if (!Number.isInteger(surah) || !Number.isInteger(ayah) || surah < 1 || surah > 114 || ayah < 1 || ayah > 286) {
    throw new ApiError(400, "Invalid ayah");
  }

  const done = surah === 114 && ayah >= 6;
  const sql = await getDb();
  await sql`
    UPDATE khatmas
    SET current_surah = ${surah},
        current_ayah = ${ayah},
        last_read_by = ${me.id},
        is_completed = ${done},
        last_read_at = NOW()
    WHERE id = ${id}
  `;

  if (ayahsRead > 0) {
    await awardPointsAndCheckStreak(me, ayahsRead);
  }
  await logActivity(id, me.id, done ? "COMPLETE" : "CHECKPOINT", surah, ayah);
  return getKhatma(id, me);
}

export async function shareKhatma(id: number, me: DbUser) {
  const row = await loadAccessibleRow(id, me);
  if (!row.invite_code) {
    const sql = await getDb();
    let code = randomCode();
    for (let tries = 0; tries < 10; tries++) {
      const existing = await sql`SELECT 1 FROM khatmas WHERE invite_code = ${code} LIMIT 1`;
      if (existing.length === 0) break;
      code = randomCode();
    }
    await sql`UPDATE khatmas SET invite_code = ${code}, last_read_at = NOW() WHERE id = ${id}`;
  }
  return getKhatma(id, me);
}

export async function joinKhatma(rawCode: string, me: DbUser) {
  const code = (rawCode ?? "").trim().toUpperCase();
  if (!code) throw new ApiError(404, "Code introuvable");

  const sql = await getDb();
  const rows = await sql`SELECT * FROM khatmas WHERE invite_code = ${code} LIMIT 1`;
  if (rows.length === 0) {
    throw new ApiError(404, "Code introuvable");
  }

  const k = rows[0];
  const khatmaId = Number(k.id);
  const isOwner = Number(k.user_id) === me.id;
  const memberCheck = await sql`
    SELECT 1 FROM khatma_members WHERE khatma_id = ${khatmaId} AND user_id = ${me.id} LIMIT 1
  `;

  if (!isOwner && memberCheck.length === 0) {
    const countRows = await sql`SELECT COUNT(*)::int AS cnt FROM khatma_members WHERE khatma_id = ${khatmaId}`;
    if (Number(countRows[0].cnt) >= 20) {
      throw new ApiError(409, "Room complète");
    }
    await sql`
      INSERT INTO khatma_members (khatma_id, user_id)
      VALUES (${khatmaId}, ${me.id})
      ON CONFLICT DO NOTHING
    `;
    await logActivity(khatmaId, me.id, "JOIN", Number(k.current_surah ?? 1), Number(k.current_ayah ?? 1));
  }

  return getKhatma(khatmaId, me);
}

export async function leaveOrDeleteKhatma(id: number, me: DbUser) {
  const row = await loadAccessibleRow(id, me);
  const sql = await getDb();
  if (Number(row.user_id) === me.id) {
    await sql`DELETE FROM khatma_activity WHERE khatma_id = ${id}`;
    await sql`DELETE FROM khatmas WHERE id = ${id}`;
  } else {
    await sql`DELETE FROM khatma_members WHERE khatma_id = ${id} AND user_id = ${me.id}`;
  }
}

export async function activityKhatma(id: number, me: DbUser) {
  await loadAccessibleRow(id, me);
  const sql = await getDb();
  const rows = await sql`
    SELECT a.id, u.username, a.type, a.surah, a.ayah, a.created_at
    FROM khatma_activity a
    JOIN users u ON u.id = a.user_id
    WHERE a.khatma_id = ${id}
    ORDER BY a.created_at DESC
    LIMIT 30
  `;
  return rows.map((r) => ({
    id: Number(r.id),
    username: String(r.username),
    type: String(r.type),
    surah: Number(r.surah ?? 1),
    ayah: Number(r.ayah ?? 1),
    createdAt: toIso(r.created_at),
  }));
}
