import { ApiError, DbUser } from "./auth";
import { addDaysStr, getDb, toDateStr, todayDateStr } from "./db";
import { awardHifdPoints } from "./gamification";

/** 3adad l-ayat dyal kol sourate (1..114) — exact match m3a HifdService.java */
export const VERSES = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98, 135, 112, 78, 118, 64, 77,
  227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85, 54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62,
  55, 78, 96, 29, 22, 24, 13, 14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42, 29,
  19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6,
];

export interface HifdPlanDto {
  method: string;
  preset: string;
  dailyNew: number;
  dailyReview: number;
  intervalFactor: number;
  maxInterval: number;
  passThreshold: number;
  manzilDays: number;
  recentDays: number;
  hintWords: number;
}

export interface HifdSurahDto {
  surah: number;
  fromAyah: number;
  toAyah: number;
  count: number;
  due: number;
  avgScore: number | null;
  /** Ayat li l-score l-akhir dyalhom ta7t 80% (bach n-rkzo 3lihom) */
  weak: number[];
}

export interface ReviewResultDto {
  surah: number;
  ayah: number;
  quality: number;
  passed: boolean;
  intervalDays: number;
  nextReviewDate: string;
  points: number;
  totalPoints: number;
}

interface HifdRecordRow {
  id: number;
  surahNumber: number;
  ayahNumber: number;
  repetitions: number;
  easeFactor: number;
  intervalDays: number;
  nextReviewDate: string;
  memorizedAt: string | null;
  lastReviewedAt: string | null;
  lastScore: number | null;
  bestScore: number | null;
  attempts: number;
}

function mapRecord(r: Record<string, unknown>): HifdRecordRow {
  return {
    id: Number(r.id),
    surahNumber: Number(r.surah_number),
    ayahNumber: Number(r.ayah_number),
    repetitions: Number(r.repetitions ?? 0),
    easeFactor: r.ease_factor == null ? 2.5 : Number(r.ease_factor),
    intervalDays: Number(r.interval_days ?? 0),
    nextReviewDate: toDateStr(r.next_review_date) ?? todayDateStr(),
    memorizedAt: toDateStr(r.memorized_at),
    lastReviewedAt: toDateStr(r.last_reviewed_at),
    lastScore: r.last_score == null ? null : Number(r.last_score),
    bestScore: r.best_score == null ? null : Number(r.best_score),
    attempts: Number(r.attempts ?? 0),
  };
}

function mapPlan(p: Record<string, unknown>): HifdPlanDto {
  return {
    method: String(p.method ?? "SM2"),
    preset: String(p.preset ?? "BALANCED"),
    dailyNew: Number(p.daily_new ?? 3),
    dailyReview: Number(p.daily_review ?? 25),
    intervalFactor: Number(p.interval_factor ?? 1.0),
    maxInterval: Number(p.max_interval ?? 60),
    passThreshold: Number(p.pass_threshold ?? 85),
    manzilDays: Number(p.manzil_days ?? 7),
    recentDays: Number(p.recent_days ?? 7),
    hintWords: Number(p.hint_words ?? 1),
  };
}

function checkAyah(surah: number, ayah: number) {
  if (!Number.isInteger(surah) || !Number.isInteger(ayah) || surah < 1 || surah > 114 || ayah < 1 || ayah > VERSES[surah - 1]) {
    throw new ApiError(400, "Invalid ayah");
  }
}

function clamp(v: number, min: number, max: number): number {
  const n = Number.isFinite(v) ? Math.trunc(v) : min;
  return Math.max(min, Math.min(max, n));
}

export async function planFor(userId: number): Promise<HifdPlanDto> {
  const sql = await getDb();
  const rows = await sql`SELECT * FROM hifd_plans WHERE user_id = ${userId} LIMIT 1`;
  if (rows.length > 0) return mapPlan(rows[0]);

  const inserted = await sql`
    INSERT INTO hifd_plans (user_id)
    VALUES (${userId})
    ON CONFLICT (user_id) DO UPDATE SET user_id = EXCLUDED.user_id
    RETURNING *
  `;
  return mapPlan(inserted[0]);
}

export async function updatePlan(userId: number, req: Partial<HifdPlanDto>): Promise<HifdPlanDto> {
  await planFor(userId);
  const method = req.method === "MANZIL" ? "MANZIL" : "SM2";
  const presets = new Set(["INTENSIVE", "BALANCED", "LIGHT", "CUSTOM"]);
  const preset = req.preset && presets.has(req.preset) ? req.preset : "CUSTOM";
  const dailyNew = clamp(Number(req.dailyNew ?? 3), 1, 50);
  const dailyReview = clamp(Number(req.dailyReview ?? 25), 5, 300);
  const intervalFactor = Math.max(0.3, Math.min(3, Number(req.intervalFactor ?? 1.0)));
  const maxInterval = clamp(Number(req.maxInterval ?? 60), 3, 365);
  const passThreshold = clamp(Number(req.passThreshold ?? 85), 50, 100);
  const manzilDays = clamp(Number(req.manzilDays ?? 7), 3, 60);
  const recentDays = clamp(Number(req.recentDays ?? 7), 1, 30);
  const hintWords = clamp(Number(req.hintWords ?? 1), 0, 3);

  const sql = await getDb();
  const updated = await sql`
    UPDATE hifd_plans
    SET method = ${method},
        preset = ${preset},
        daily_new = ${dailyNew},
        daily_review = ${dailyReview},
        interval_factor = ${intervalFactor},
        max_interval = ${maxInterval},
        pass_threshold = ${passThreshold},
        manzil_days = ${manzilDays},
        recent_days = ${recentDays},
        hint_words = ${hintWords}
    WHERE user_id = ${userId}
    RETURNING *
  `;
  return mapPlan(updated[0]);
}

export async function summary(userId: number): Promise<HifdSurahDto[]> {
  const sql = await getDb();
  const raw = await sql`
    SELECT * FROM hifd_records
    WHERE user_id = ${userId}
    ORDER BY surah_number ASC, ayah_number ASC
  `;
  const records = raw.map(mapRecord);
  const bySurah = new Map<number, HifdRecordRow[]>();
  for (const r of records) {
    const arr = bySurah.get(r.surahNumber) ?? [];
    arr.push(r);
    bySurah.set(r.surahNumber, arr);
  }

  const today = todayDateStr();
  const out: HifdSurahDto[] = [];
  for (const [surah, list] of bySurah.entries()) {
    const fromAyah = Math.min(...list.map((r) => r.ayahNumber));
    const toAyah = Math.max(...list.map((r) => r.ayahNumber));
    const due = list.filter((r) => r.nextReviewDate <= today).length;
    const scored = list.filter((r) => r.lastScore != null).map((r) => r.lastScore as number);
    const avgScore = scored.length > 0 ? Math.round(scored.reduce((a, b) => a + b, 0) / scored.length) : null;
    const weak = list.filter((r) => r.lastScore != null && r.lastScore < 80).map((r) => r.ayahNumber);
    out.push({ surah, fromAyah, toAyah, count: list.length, due, avgScore, weak });
  }
  return out;
}

export async function startFromSurahBeginning(userId: number, surah: number, toAyah: number): Promise<HifdSurahDto> {
  checkAyah(surah, toAyah);
  const sql = await getDb();
  const today = todayDateStr();

  // Batch insert ayahs 1..toAyah skipping existing ones via ON CONFLICT DO NOTHING
  await sql`
    INSERT INTO hifd_records (user_id, surah_number, ayah_number, next_review_date, memorized_at)
    SELECT ${userId}, ${surah}, g.a, ${today}::date, ${today}::date
    FROM generate_series(1, ${toAyah}) AS g(a)
    ON CONFLICT (user_id, surah_number, ayah_number) DO NOTHING
  `;

  const all = await summary(userId);
  const found = all.find((s) => s.surah === surah);
  if (!found) throw new ApiError(500, "Failed to start surah");
  return found;
}

function computeSabaq(all: HifdRecordRow[], plan: HifdPlanDto) {
  if (all.length === 0) {
    return { surah: 1, fromAyah: 1, toAyah: Math.min(plan.dailyNew, VERSES[0]) };
  }
  const last = [...all].sort((a, b) => {
    const ma = a.memorizedAt ?? "0000-01-01";
    const mb = b.memorizedAt ?? "0000-01-01";
    if (ma !== mb) return ma < mb ? -1 : 1;
    return a.id - b.id;
  })[all.length - 1];

  const surah = last.surahNumber;
  const have = new Set(all.filter((r) => r.surahNumber === surah).map((r) => r.ayahNumber));
  let from = 1;
  while (from <= VERSES[surah - 1] && have.has(from)) from++;

  if (from > VERSES[surah - 1]) {
    const next = (surah % 114) + 1;
    const started = all.some((r) => r.surahNumber === next);
    if (started) return null;
    return { surah: next, fromAyah: 1, toAyah: Math.min(plan.dailyNew, VERSES[next - 1]) };
  }
  return { surah, fromAyah: from, toAyah: Math.min(VERSES[surah - 1], from + plan.dailyNew - 1) };
}

export async function today(userId: number) {
  const plan = await planFor(userId);
  const sql = await getDb();
  const todayStr = todayDateStr();
  const raw = await sql`
    SELECT * FROM hifd_records
    WHERE user_id = ${userId}
    ORDER BY surah_number ASC, ayah_number ASC
  `;
  const all = raw.map(mapRecord);

  const due = all
    .filter((r) => r.nextReviewDate <= todayStr)
    .sort((a, b) => {
      if (a.nextReviewDate !== b.nextReviewDate) return a.nextReviewDate < b.nextReviewDate ? -1 : 1;
      if (a.surahNumber !== b.surahNumber) return a.surahNumber - b.surahNumber;
      return a.ayahNumber - b.ayahNumber;
    });

  const manzil = plan.method === "MANZIL";
  const recentLimit = addDaysStr(todayStr, -plan.recentDays);

  const items = due
    .slice(0, plan.dailyReview)
    .map((r) => {
      let group: string;
      if (manzil) {
        group = r.memorizedAt != null && r.memorizedAt >= recentLimit ? "SABQI" : "MANZIL";
      } else {
        const weak = (r.lastScore != null && r.lastScore < plan.passThreshold) || r.easeFactor < 2.0;
        group = weak ? "WEAK" : "DUE";
      }
      return {
        surah: r.surahNumber,
        ayah: r.ayahNumber,
        lastScore: r.lastScore,
        intervalDays: r.intervalDays,
        group,
      };
    })
    .sort((a, b) => {
      if (a.group !== b.group) return a.group < b.group ? -1 : 1;
      if (a.surah !== b.surah) return a.surah - b.surah;
      return a.ayah - b.ayah;
    });

  const doneToday = all.filter((r) => r.lastReviewedAt === todayStr).length;
  return {
    plan,
    items,
    sabaq: computeSabaq(all, plan),
    dueTotal: due.length,
    doneToday,
    memorized: all.length,
  };
}

export function qualityFromAccuracy(acc: number, pass: number): number {
  if (acc >= 98) return 5;
  if (acc >= Math.max(pass, 88)) return 4;
  if (acc >= pass) return 3;
  if (acc >= pass - 20) return 2;
  if (acc >= 30) return 1;
  return 0;
}

function scheduleValues(existing: HifdRecordRow | null, q: number, plan: HifdPlanDto) {
  const todayStr = todayDateStr();
  let reps = existing?.repetitions ?? 0;
  let interval = existing?.intervalDays ?? 0;
  let ease = existing?.easeFactor ?? 2.5;
  const memorizedAt = existing?.memorizedAt ?? todayStr;

  if (q < 3) {
    reps = 0;
    interval = 1;
  } else if (plan.method === "MANZIL") {
    reps++;
    const recentLimit = addDaysStr(todayStr, -plan.recentDays);
    const recent = memorizedAt >= recentLimit;
    interval = recent ? 1 : q === 5 ? plan.manzilDays + Math.trunc(plan.manzilDays / 2) : plan.manzilDays;
  } else {
    reps++;
    if (reps === 1) interval = 1;
    else if (reps === 2) interval = Math.max(2, Math.round(6 * plan.intervalFactor));
    else interval = Math.round(Math.max(1, interval) * ease);
  }

  ease = Math.max(1.3, ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  interval = Math.max(1, Math.min(plan.maxInterval, interval));
  const nextReviewDate = addDaysStr(todayStr, interval);

  return { reps, interval, ease, memorizedAt, lastReviewedAt: todayStr, nextReviewDate };
}

export async function reviewAyah(user: DbUser, surah: number, ayah: number, quality: number): Promise<ReviewResultDto> {
  checkAyah(surah, ayah);
  const q = clamp(Number(quality ?? 0), 0, 5);
  const plan = await planFor(user.id);
  const sql = await getDb();

  const existingRows = await sql`
    SELECT * FROM hifd_records
    WHERE user_id = ${user.id} AND surah_number = ${surah} AND ayah_number = ${ayah}
    LIMIT 1
  `;
  const existing = existingRows.length > 0 ? mapRecord(existingRows[0]) : null;
  const s = scheduleValues(existing, q, plan);

  await sql`
    INSERT INTO hifd_records (
      user_id, surah_number, ayah_number, repetitions, ease_factor, interval_days,
      next_review_date, memorized_at, last_reviewed_at
    ) VALUES (
      ${user.id}, ${surah}, ${ayah}, ${s.reps}, ${s.ease}, ${s.interval},
      ${s.nextReviewDate}::date, ${s.memorizedAt}::date, ${s.lastReviewedAt}::date
    )
    ON CONFLICT (user_id, surah_number, ayah_number) DO UPDATE SET
      repetitions = ${s.reps},
      ease_factor = ${s.ease},
      interval_days = ${s.interval},
      next_review_date = ${s.nextReviewDate}::date,
      memorized_at = COALESCE(hifd_records.memorized_at, ${s.memorizedAt}::date),
      last_reviewed_at = ${s.lastReviewedAt}::date
  `;

  const pts = q >= 3 ? 3 : 1;
  const updatedUser = await awardHifdPoints(user, pts);
  return {
    surah,
    ayah,
    quality: q,
    passed: q >= 3,
    intervalDays: s.interval,
    nextReviewDate: s.nextReviewDate,
    points: pts,
    totalPoints: updatedUser.nourPoints,
  };
}

export async function tasmia(
  user: DbUser,
  surah: number,
  ayah: number,
  accuracy: number,
  mistakes: number,
): Promise<ReviewResultDto> {
  checkAyah(surah, ayah);
  const acc = clamp(Number(accuracy ?? 0), 0, 100);
  const plan = await planFor(user.id);
  const q = qualityFromAccuracy(acc, plan.passThreshold);
  const passed = acc >= plan.passThreshold;

  const sql = await getDb();
  const existingRows = await sql`
    SELECT * FROM hifd_records
    WHERE user_id = ${user.id} AND surah_number = ${surah} AND ayah_number = ${ayah}
    LIMIT 1
  `;
  const existing = existingRows.length > 0 ? mapRecord(existingRows[0]) : null;
  const s = scheduleValues(existing, q, plan);
  const bestScore = Math.max(existing?.bestScore ?? 0, acc);
  const attempts = (existing?.attempts ?? 0) + 1;

  await sql`
    INSERT INTO hifd_records (
      user_id, surah_number, ayah_number, repetitions, ease_factor, interval_days,
      next_review_date, memorized_at, last_reviewed_at, last_score, best_score, attempts
    ) VALUES (
      ${user.id}, ${surah}, ${ayah}, ${s.reps}, ${s.ease}, ${s.interval},
      ${s.nextReviewDate}::date, ${s.memorizedAt}::date, ${s.lastReviewedAt}::date,
      ${acc}, ${bestScore}, ${attempts}
    )
    ON CONFLICT (user_id, surah_number, ayah_number) DO UPDATE SET
      repetitions = ${s.reps},
      ease_factor = ${s.ease},
      interval_days = ${s.interval},
      next_review_date = ${s.nextReviewDate}::date,
      memorized_at = COALESCE(hifd_records.memorized_at, ${s.memorizedAt}::date),
      last_reviewed_at = ${s.lastReviewedAt}::date,
      last_score = ${acc},
      best_score = ${bestScore},
      attempts = ${attempts}
  `;

  const points = passed ? 10 + (acc >= 98 ? 5 : 0) + (mistakes === 0 ? 2 : 0) : acc >= 50 ? 2 : 0;
  const updatedUser = await awardHifdPoints(user, points);
  return {
    surah,
    ayah,
    quality: q,
    passed,
    intervalDays: s.interval,
    nextReviewDate: s.nextReviewDate,
    points,
    totalPoints: updatedUser.nourPoints,
  };
}

/* ── Gestion dyal l-programme: 7ded / beddel / 3awed / m7i ── */

/** Kay-7ded l-ayat dyal sourate f [fromAyah..toAyah]: kay-m7i li bra w kay-zid li na9sin (l-ta9dim dyal li b9aw kaytsjjel). */
export async function setSurahRange(userId: number, surah: number, fromAyah: number, toAyah: number): Promise<HifdSurahDto> {
  checkAyah(surah, fromAyah);
  checkAyah(surah, toAyah);
  if (fromAyah > toAyah) throw new ApiError(400, "Invalid range");
  const sql = await getDb();
  const today = todayDateStr();
  await sql`
    DELETE FROM hifd_records
    WHERE user_id = ${userId} AND surah_number = ${surah}
      AND (ayah_number < ${fromAyah} OR ayah_number > ${toAyah})
  `;
  await sql`
    INSERT INTO hifd_records (user_id, surah_number, ayah_number, next_review_date, memorized_at)
    SELECT ${userId}, ${surah}, g.a, ${today}::date, ${today}::date
    FROM generate_series(${fromAyah}, ${toAyah}) AS g(a)
    ON CONFLICT (user_id, surah_number, ayah_number) DO NOTHING
  `;
  const found = (await summary(userId)).find((s) => s.surah === surah);
  if (!found) throw new ApiError(500, "Failed to update surah");
  return found;
}

/** Kay-m7i sourate kamla mn l-7ifd. */
export async function deleteSurah(userId: number, surah: number): Promise<{ deleted: number }> {
  if (!Number.isInteger(surah) || surah < 1 || surah > 114) throw new ApiError(400, "Invalid surah");
  const sql = await getDb();
  const rows = await sql`
    DELETE FROM hifd_records WHERE user_id = ${userId} AND surah_number = ${surah} RETURNING id
  `;
  return { deleted: rows.length };
}

/** Kay-rejje3 l-moraja3a dyal sourate mn l-bdya (kolchi due lyoum), bla ma ytmse7 l-7ifd. */
export async function resetSurah(userId: number, surah: number): Promise<HifdSurahDto> {
  if (!Number.isInteger(surah) || surah < 1 || surah > 114) throw new ApiError(400, "Invalid surah");
  const sql = await getDb();
  const today = todayDateStr();
  await sql`
    UPDATE hifd_records
    SET repetitions = 0, ease_factor = 2.5, interval_days = 0,
        next_review_date = ${today}::date, last_score = NULL
    WHERE user_id = ${userId} AND surah_number = ${surah}
  `;
  const found = (await summary(userId)).find((s) => s.surah === surah);
  if (!found) throw new ApiError(404, "Surah not found");
  return found;
}

/** Kay-rejje3 l-programme l-i3dadat l-asliya. */
export async function resetPlan(userId: number): Promise<HifdPlanDto> {
  const sql = await getDb();
  await sql`DELETE FROM hifd_plans WHERE user_id = ${userId}`;
  return planFor(userId);
}

/** Kay-m7i l-7ifd kamel (ga3 s-souwar). */
export async function deleteAllHifd(userId: number): Promise<{ deleted: number }> {
  const sql = await getDb();
  const rows = await sql`DELETE FROM hifd_records WHERE user_id = ${userId} RETURNING id`;
  return { deleted: rows.length };
}
