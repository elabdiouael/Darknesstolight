import crypto from "crypto";
import { NextRequest, NextResponse, connection } from "next/server";
import { ApiError, checkPassword, handleApiError, hashPassword, requireUser, signToken } from "@/lib/server/auth";
import { getDb, toDateStr, todayDateStr, toIso } from "@/lib/server/db";
import { awardPointsAndCheckStreak } from "@/lib/server/gamification";
import {
  deleteAllHifd,
  deleteSurah,
  planFor,
  resetPlan,
  resetSurah,
  reviewAyah,
  setSurahRange,
  startFromSurahBeginning,
  summary,
  tasmia,
  today,
  updatePlan,
} from "@/lib/server/hifd";
import {
  activityKhatma,
  checkpointKhatma,
  createKhatma,
  getKhatma,
  joinKhatma,
  leaveOrDeleteKhatma,
  listMine,
  shareKhatma,
} from "@/lib/server/khatma";
import {
  getAllSurahs,
  getAudioReciters,
  getAyahEditions,
  getAyahWordByWord,
  getEditions,
  getPopularReciters,
  getRandomAyah,
  getSpecificAyah,
  getSurahWithAudio,
  getSurahWithTafsir,
  searchQuran,
} from "@/lib/server/quran";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Auth-Token",
};

function withCors(res: NextResponse): NextResponse {
  Object.entries(CORS_HEADERS).forEach(([k, v]) => res.headers.set(k, v));
  return res;
}

function jsonRes(data: unknown, status = 200): NextResponse {
  return withCors(NextResponse.json(data, { status }));
}

function textRes(text: string, status = 200): NextResponse {
  return withCors(new NextResponse(text, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } }));
}

function emptyRes(status = 204): NextResponse {
  return withCors(new NextResponse(null, { status }));
}

async function readJson<T = Record<string, unknown>>(req: NextRequest): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new ApiError(400, "Invalid JSON body");
  }
}

async function dispatch(req: NextRequest, path: string[]): Promise<NextResponse> {
  await connection();
  const method = req.method.toUpperCase();
  const [root, s1, s2, s3, s4, s5] = path;

  // ===================== HEALTH =====================
  if (root === "health" && path.length === 1 && method === "GET") {
    return jsonRes({ service: "darktolight-vercel-api", status: "UP" });
  }

  // ===================== AUTH =====================
  if (root === "auth" && path.length === 2 && method === "POST") {
    if (s1 === "register") {
      const body = await readJson<{ username?: string; email?: string; password?: string }>(req);
      const username = (body.username ?? "").trim();
      const email = (body.email ?? "").trim();
      const password = body.password ?? "";
      if (!username || !email || !password) {
        throw new ApiError(400, "Champs obligatoires manquants");
      }
      const sql = await getDb();
      const exists = await sql`
        SELECT 1 FROM users WHERE email = ${email} OR username = ${username} LIMIT 1
      `;
      if (exists.length > 0) {
        throw new ApiError(409, "Email ou username déjà utilisé");
      }
      const hashed = await hashPassword(password);
      await sql`
        INSERT INTO users (username, email, password, nour_points, current_streak)
        VALUES (${username}, ${email}, ${hashed}, 0, 0)
      `;
      const token = await signToken(email);
      return jsonRes({ token });
    }

    if (s1 === "login") {
      const body = await readJson<{ email?: string; password?: string }>(req);
      const email = (body.email ?? "").trim();
      const password = body.password ?? "";
      if (!email || !password) {
        throw new ApiError(401, "unauthorized");
      }
      const sql = await getDb();
      const rows = await sql`SELECT * FROM users WHERE email = ${email} LIMIT 1`;
      if (rows.length === 0) {
        throw new ApiError(401, "unauthorized");
      }
      const ok = await checkPassword(password, String(rows[0].password ?? ""));
      if (!ok) {
        throw new ApiError(401, "unauthorized");
      }
      const token = await signToken(String(rows[0].email));
      return jsonRes({ token });
    }
  }

  // ===================== QURAN (PUBLIC) =====================
  if (root === "quran" && method === "GET") {
    const sp = req.nextUrl.searchParams;
    if (s1 === "surahs" && path.length === 2) {
      return jsonRes(await getAllSurahs());
    }
    if (s1 === "surah" && s3 === "audio" && path.length === 5) {
      return jsonRes(await getSurahWithAudio(Number(s2), s4));
    }
    if (s1 === "surah" && s3 === "tafsir" && path.length === 5) {
      return jsonRes(await getSurahWithTafsir(Number(s2), s4));
    }
    if (s1 === "ayah" && s2 === "random" && path.length === 3) {
      return jsonRes(await getRandomAyah());
    }
    if (s1 === "ayah" && path.length === 4) {
      return jsonRes(await getSpecificAyah(Number(s2), Number(s3), sp.get("edition") ?? "ar.alafasy"));
    }
    if (s1 === "ayah" && s4 === "words" && path.length === 5) {
      return jsonRes(await getAyahWordByWord(Number(s2), Number(s3), sp.get("language") ?? "en"));
    }
    if (s1 === "ayah" && s4 === "editions" && path.length === 6) {
      return jsonRes(await getAyahEditions(Number(s2), Number(s3), s5));
    }
    if (s1 === "editions" && path.length === 3) {
      return jsonRes(await getEditions(s2));
    }
    if (s1 === "reciters" && s2 === "audio" && path.length === 3) {
      return jsonRes(await getAudioReciters());
    }
    if (s1 === "reciters" && path.length === 2) {
      return jsonRes(await getPopularReciters());
    }
    if (s1 === "search" && path.length === 2) {
      return jsonRes(await searchQuran(sp.get("q") ?? ""));
    }
  }

  // ===================== PROTECTED ROUTES =====================
  const me = await requireUser(req);

  // --- /api/v1/me ---
  if (root === "me" && path.length === 1 && method === "GET") {
    return jsonRes({
      id: me.id,
      username: me.username,
      email: me.email,
      nourPoints: me.nourPoints,
      currentStreak: me.currentStreak,
      createdAt: me.createdAt,
    });
  }

  // --- /api/v1/khatma ---
  if (root === "khatma") {
    if (path.length === 1 && method === "GET") {
      return jsonRes(await listMine(me));
    }
    if (path.length === 1 && method === "POST") {
      const body = await readJson<{ title?: string; template?: string; targetDays?: number }>(req);
      return jsonRes(await createKhatma(body, me));
    }
    if (path.length === 2 && s1 === "join" && method === "POST") {
      const body = await readJson<{ code?: string }>(req);
      return jsonRes(await joinKhatma(body.code ?? "", me));
    }
    if (path.length === 2 && method === "GET") {
      return jsonRes(await getKhatma(Number(s1), me));
    }
    if (path.length === 2 && method === "DELETE") {
      await leaveOrDeleteKhatma(Number(s1), me);
      return emptyRes(204);
    }
    if (path.length === 3 && s2 === "checkpoint" && method === "PUT") {
      const body = await readJson<{ surah: number; ayah: number; ayahsRead: number }>(req);
      return jsonRes(await checkpointKhatma(Number(s1), body, me));
    }
    if (path.length === 3 && s2 === "share" && method === "POST") {
      return jsonRes(await shareKhatma(Number(s1), me));
    }
    if (path.length === 3 && s2 === "activity" && method === "GET") {
      return jsonRes(await activityKhatma(Number(s1), me));
    }
  }

  // --- /api/v1/hifd ---
  if (root === "hifd") {
    if (path.length === 1 && method === "GET") {
      return jsonRes(await summary(me.id));
    }
    if (path.length === 2 && s1 === "start" && method === "POST") {
      const body = await readJson<{ surah: number; toAyah: number }>(req);
      return jsonRes(await startFromSurahBeginning(me.id, Number(body.surah), Number(body.toAyah)));
    }
    if (path.length === 2 && s1 === "review" && method === "POST") {
      const body = await readJson<{ surah: number; ayah: number; quality: number }>(req);
      return jsonRes(await reviewAyah(me, Number(body.surah), Number(body.ayah), Number(body.quality)));
    }
    if (path.length === 2 && s1 === "tasmia" && method === "POST") {
      const body = await readJson<{ surah: number; ayah: number; accuracy: number; mistakes?: number }>(req);
      return jsonRes(
        await tasmia(me, Number(body.surah), Number(body.ayah), Number(body.accuracy), Number(body.mistakes ?? 0)),
      );
    }
    if (path.length === 2 && s1 === "today" && method === "GET") {
      return jsonRes(await today(me.id));
    }
    if (path.length === 2 && s1 === "plan" && method === "GET") {
      return jsonRes(await planFor(me.id));
    }
    if (path.length === 2 && s1 === "plan" && method === "PUT") {
      const body = await readJson(req);
      return jsonRes(await updatePlan(me.id, body));
    }
    if (path.length === 2 && s1 === "plan" && method === "DELETE") {
      return jsonRes(await resetPlan(me.id));
    }
    if (path.length === 1 && method === "DELETE") {
      return jsonRes(await deleteAllHifd(me.id));
    }
    if (path.length === 3 && s1 === "surah" && method === "PUT") {
      const body = await readJson<{ fromAyah: number; toAyah: number }>(req);
      return jsonRes(await setSurahRange(me.id, Number(s2), Number(body.fromAyah), Number(body.toAyah)));
    }
    if (path.length === 3 && s1 === "surah" && method === "DELETE") {
      return jsonRes(await deleteSurah(me.id, Number(s2)));
    }
    if (path.length === 4 && s1 === "surah" && path[3] === "reset" && method === "POST") {
      return jsonRes(await resetSurah(me.id, Number(s2)));
    }
  }

  // --- /api/v1/khawatir ---
  if (root === "khawatir") {
    const sql = await getDb();
    if (path.length === 1 && method === "GET") {
      const rows = await sql`
        SELECT * FROM khawatir WHERE user_id = ${me.id} ORDER BY created_at DESC
      `;
      return jsonRes(
        rows.map((k) => ({
          id: Number(k.id),
          surah: Number(k.surah_number),
          ayah: Number(k.ayah_number),
          content: String(k.content),
          createdAt: toIso(k.created_at),
        })),
      );
    }
    if (path.length === 1 && method === "POST") {
      const body = await readJson<{ surah: number; ayah: number; content: string }>(req);
      const content = (body.content ?? "").trim();
      const surah = Number(body.surah);
      const ayah = Number(body.ayah);
      if (!content || content.length > 2000) throw new ApiError(400, "Contenu invalide");
      if (!Number.isInteger(surah) || !Number.isInteger(ayah) || surah < 1 || surah > 114 || ayah < 1 || ayah > 286) {
        throw new ApiError(400, "Invalid ayah");
      }
      const inserted = await sql`
        INSERT INTO khawatir (user_id, surah_number, ayah_number, content)
        VALUES (${me.id}, ${surah}, ${ayah}, ${content})
        RETURNING *
      `;
      const k = inserted[0];
      return jsonRes({
        id: Number(k.id),
        surah: Number(k.surah_number),
        ayah: Number(k.ayah_number),
        content: String(k.content),
        createdAt: toIso(k.created_at),
      });
    }
    if (path.length === 2 && method === "DELETE") {
      const id = Number(s1);
      const rows = await sql`SELECT * FROM khawatir WHERE id = ${id} LIMIT 1`;
      if (rows.length === 0) throw new ApiError(404, "Introuvable");
      if (Number(rows[0].user_id) !== me.id) throw new ApiError(403, "Accès refusé");
      await sql`DELETE FROM khawatir WHERE id = ${id}`;
      return emptyRes(204);
    }
  }

  // --- /api/v1/progress ---
  if (root === "progress") {
    const sql = await getDb();
    if (path.length === 2 && s1 === "me" && method === "GET") {
      let khatmas = await sql`SELECT * FROM khatmas WHERE user_id = ${me.id} ORDER BY last_read_at DESC NULLS LAST`;
      if (khatmas.length === 0) {
        khatmas = await sql`
          INSERT INTO khatmas (user_id, current_surah, current_ayah, is_completed)
          VALUES (${me.id}, 1, 1, FALSE)
          RETURNING *
        `;
      }
      const activeKhatma = khatmas[0];

      const rawRooms = await sql`
        SELECT r.*, cu.username AS creator_username, pu.username AS partner_username, lu.username AS last_reader_username
        FROM duo_khatma_rooms r
        JOIN users cu ON cu.id = r.creator_id
        LEFT JOIN users pu ON pu.id = r.partner_id
        LEFT JOIN users lu ON lu.id = r.last_read_by
        WHERE r.creator_id = ${me.id} OR r.partner_id = ${me.id}
        ORDER BY r.last_read_at DESC NULLS LAST
      `;

      const duoRooms = rawRooms.map((r) => ({
        id: Number(r.id),
        roomCode: String(r.room_code),
        creatorUsername: String(r.creator_username),
        partnerUsername: r.partner_username ? String(r.partner_username) : "Waiting for Partner...",
        currentSurah: Number(r.current_surah ?? 1),
        currentAyah: Number(r.current_ayah ?? 1),
        lastReadBy: r.last_reader_username ? String(r.last_reader_username) : "Start reading!",
      }));

      const rawKhawatir = await sql`SELECT * FROM khawatir WHERE user_id = ${me.id} ORDER BY created_at DESC`;
      const khawatirList = rawKhawatir.map((k) => ({
        id: Number(k.id),
        surahNumber: Number(k.surah_number),
        ayahNumber: Number(k.ayah_number),
        content: String(k.content),
        createdAt: toIso(k.created_at),
      }));

      const todayStr = todayDateStr();
      const rawHifd = await sql`
        SELECT * FROM hifd_records WHERE user_id = ${me.id} ORDER BY surah_number ASC, ayah_number ASC
      `;
      const hifdRecords = rawHifd.map((h) => {
        const nextRev = toDateStr(h.next_review_date) ?? todayStr;
        return {
          id: Number(h.id),
          surahNumber: Number(h.surah_number),
          ayahNumber: Number(h.ayah_number),
          repetitions: Number(h.repetitions ?? 0),
          intervalDays: Number(h.interval_days ?? 0),
          easeFactor: Number(h.ease_factor ?? 2.5),
          nextReviewDate: nextRev,
          dueToday: nextRev <= todayStr,
        };
      });

      return jsonRes({
        userId: me.id,
        username: me.username,
        nourPoints: me.nourPoints,
        currentStreak: me.currentStreak,
        activeKhatma: {
          id: Number(activeKhatma.id),
          currentSurah: Number(activeKhatma.current_surah),
          currentAyah: Number(activeKhatma.current_ayah),
        },
        duoRooms,
        khawatir: khawatirList,
        hifdRecords,
      });
    }

    if (path.length === 3 && s1 === "khatma" && s2 === "update" && method === "POST") {
      const body = await readJson<{ surah: number; ayah: number; ayahsRead: number }>(req);
      const khatmas = await sql`SELECT * FROM khatmas WHERE user_id = ${me.id} ORDER BY last_read_at DESC NULLS LAST LIMIT 1`;
      if (khatmas.length === 0) return textRes("Ma kayna 7ta khatma", 400);
      await sql`
        UPDATE khatmas SET current_surah = ${Number(body.surah)}, current_ayah = ${Number(body.ayah)}, last_read_at = NOW()
        WHERE id = ${Number(khatmas[0].id)}
      `;
      await awardPointsAndCheckStreak(me, Number(body.ayahsRead ?? 0));
      return textRes("Progress updated!");
    }

    if (path.length === 3 && s1 === "duo" && s2 === "create" && method === "POST") {
      const roomCode = crypto.randomUUID().slice(0, 6).toUpperCase();
      await sql`
        INSERT INTO duo_khatma_rooms (room_code, creator_id) VALUES (${roomCode}, ${me.id})
      `;
      return textRes(roomCode);
    }

    if (path.length === 3 && s1 === "duo" && s2 === "join" && method === "POST") {
      const body = await readJson<{ roomCode: string }>(req);
      const code = (body.roomCode ?? "").trim().toUpperCase();
      const rooms = await sql`SELECT * FROM duo_khatma_rooms WHERE room_code = ${code} LIMIT 1`;
      if (rooms.length === 0) throw new ApiError(404, "Room ma kaynaach");
      if (rooms[0].partner_id != null) throw new ApiError(409, "Room déjà 3amra b 2 nass");
      await sql`UPDATE duo_khatma_rooms SET partner_id = ${me.id}, last_read_at = NOW() WHERE id = ${Number(rooms[0].id)}`;
      return textRes("Joined room!");
    }

    if (path.length === 4 && s1 === "duo" && s3 === "update" && method === "POST") {
      const body = await readJson<{ surah: number; ayah: number; ayahsRead: number }>(req);
      const rooms = await sql`SELECT * FROM duo_khatma_rooms WHERE room_code = ${s2} LIMIT 1`;
      if (rooms.length === 0) throw new ApiError(404, "Room ma kaynaach");
      await sql`
        UPDATE duo_khatma_rooms
        SET current_surah = ${Number(body.surah)}, current_ayah = ${Number(body.ayah)}, last_read_by = ${me.id}, last_read_at = NOW()
        WHERE id = ${Number(rooms[0].id)}
      `;
      await awardPointsAndCheckStreak(me, Number(body.ayahsRead ?? 0));
      return textRes("Duo Khatma updated!");
    }

    if (path.length === 3 && s1 === "khawatir" && s2 === "add" && method === "POST") {
      const body = await readJson<{ surah: number; ayah: number; content: string }>(req);
      const saved = await sql`
        INSERT INTO khawatir (user_id, surah_number, ayah_number, content)
        VALUES (${me.id}, ${Number(body.surah)}, ${Number(body.ayah)}, ${String(body.content ?? "")})
        RETURNING *
      `;
      const k = saved[0];
      return jsonRes({
        id: Number(k.id),
        surahNumber: Number(k.surah_number),
        ayahNumber: Number(k.ayah_number),
        content: String(k.content),
        createdAt: toIso(k.created_at),
      });
    }

    if (path.length === 3 && s1 === "khawatir" && method === "DELETE") {
      await sql`DELETE FROM khawatir WHERE id = ${Number(s2)} AND user_id = ${me.id}`;
      return textRes("Deleted");
    }

    if (path.length === 3 && s1 === "hifd" && s2 === "review" && method === "POST") {
      const body = await readJson<{ surah: number; ayah: number; quality: number }>(req);
      const surah = Number(body.surah);
      const ayah = Number(body.ayah);
      await reviewAyah(me, surah, ayah, Number(body.quality));
      const rows = await sql`
        SELECT * FROM hifd_records WHERE user_id = ${me.id} AND surah_number = ${surah} AND ayah_number = ${ayah} LIMIT 1
      `;
      const h = rows[0];
      const nextRev = toDateStr(h.next_review_date) ?? todayDateStr();
      return jsonRes({
        id: Number(h.id),
        surahNumber: Number(h.surah_number),
        ayahNumber: Number(h.ayah_number),
        repetitions: Number(h.repetitions ?? 0),
        intervalDays: Number(h.interval_days ?? 0),
        easeFactor: Number(h.ease_factor ?? 2.5),
        nextReviewDate: nextRev,
        dueToday: nextRev <= todayDateStr(),
      });
    }

    if (path.length === 3 && s1 === "hifd" && method === "DELETE") {
      await sql`DELETE FROM hifd_records WHERE id = ${Number(s2)} AND user_id = ${me.id}`;
      return textRes("Deleted");
    }
  }

  throw new ApiError(404, `Endpoint introuvable: ${method} /api/v1/${path.join("/")}`);
}

type RouteCtx = { params: Promise<{ path: string[] }> };

async function handle(req: NextRequest, ctx: RouteCtx): Promise<NextResponse> {
  try {
    const { path } = await ctx.params;
    return await dispatch(req, path);
  } catch (err) {
    return withCors(handleApiError(err));
  }
}

export async function GET(req: NextRequest, ctx: RouteCtx) {
  return handle(req, ctx);
}
export async function POST(req: NextRequest, ctx: RouteCtx) {
  return handle(req, ctx);
}
export async function PUT(req: NextRequest, ctx: RouteCtx) {
  return handle(req, ctx);
}
export async function PATCH(req: NextRequest, ctx: RouteCtx) {
  return handle(req, ctx);
}
export async function DELETE(req: NextRequest, ctx: RouteCtx) {
  return handle(req, ctx);
}
export async function OPTIONS() {
  return emptyRes(204);
}
