import { DbUser, mapUser } from "./auth";
import { getDb, toDateStr, todayDateStr } from "./db";

/** Points dyal l-9raya: 5 l kol aya (+ streak + bonus Fajr/Qiyam) */
export async function awardPointsAndCheckStreak(user: DbUser, ayahsReadCount: number): Promise<DbUser> {
  return award(user, ayahsReadCount * 5);
}

/** Points dyal l-7ifd (tasmi3 / mouraja3a) */
export async function awardHifdPoints(user: DbUser, points: number): Promise<DbUser> {
  return award(user, points);
}

async function award(user: DbUser, basePoints: number): Promise<DbUser> {
  const sql = await getDb();
  const now = new Date();
  const today = todayDateStr();
  const yesterdayDate = new Date(`${today}T00:00:00.000Z`);
  yesterdayDate.setUTCDate(yesterdayDate.getUTCDate() - 1);
  const yesterday = yesterdayDate.toISOString().slice(0, 10);

  let streak = user.currentStreak ?? 0;
  const lastRead = toDateStr(user.lastReadDate);

  if (lastRead) {
    if (lastRead === yesterday) {
      streak = streak + 1;
    } else if (lastRead < yesterday) {
      streak = 1;
    }
    // lastRead === today -> streak stays unchanged
  } else {
    streak = 1;
  }

  // Bonus Fajr / Qiyam (bin 3:00 w 6:00) -> double
  const hour = now.getHours();
  const minute = now.getMinutes();
  const mins = hour * 60 + minute;
  let points = basePoints;
  if (mins > 180 && mins < 360) {
    points *= 2;
  }

  const newPoints = (user.nourPoints ?? 0) + Math.max(0, points);
  const rows = await sql`
    UPDATE users
    SET current_streak = ${streak},
        last_read_date = NOW(),
        nour_points = ${newPoints}
    WHERE id = ${user.id}
    RETURNING *
  `;
  return mapUser(rows[0]);
}
