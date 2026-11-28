import crypto from "crypto";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { NextRequest, NextResponse } from "next/server";
import { getDb, toIso } from "./db";

const DEFAULT_SECRET = "404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970";

function getSigningKey(): Uint8Array {
  const raw = (process.env.JWT_SECRET || DEFAULT_SECRET).trim();
  try {
    const buf = Buffer.from(raw, "base64");
    if (buf.length >= 32 && buf.toString("base64").replace(/=+$/, "") === raw.replace(/=+$/, "")) {
      return new Uint8Array(buf);
    }
  } catch {
    // fallback to SHA-256
  }
  return new Uint8Array(crypto.createHash("sha256").update(raw, "utf8").digest());
}

export interface DbUser {
  id: number;
  username: string;
  email: string;
  password: string;
  nourPoints: number;
  currentStreak: number;
  lastReadDate: Date | null;
  createdAt: string;
}

export function mapUser(row: Record<string, unknown>): DbUser {
  return {
    id: Number(row.id),
    username: String(row.username),
    email: String(row.email),
    password: String(row.password ?? ""),
    nourPoints: Number(row.nour_points ?? 0),
    currentStreak: Number(row.current_streak ?? 0),
    lastReadDate: row.last_read_date ? new Date(String(row.last_read_date)) : null,
    createdAt: toIso(row.created_at),
  };
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function signToken(email: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(email)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSigningKey());
}

export async function verifyToken(token: string): Promise<string> {
  const { payload } = await jwtVerify(token, getSigningKey(), { algorithms: ["HS256"] });
  if (!payload.sub) throw new ApiError(401, "unauthorized");
  return payload.sub;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function checkPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function requireUser(req: NextRequest): Promise<DbUser> {
  const xToken = req.headers.get("x-auth-token");
  const authHeader = req.headers.get("authorization");
  let token: string | null = null;

  if (xToken && xToken.trim()) {
    token = xToken.startsWith("Bearer ") ? xToken.slice(7).trim() : xToken.trim();
  } else if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.slice(7).trim();
  }

  if (!token) {
    throw new ApiError(401, "unauthorized");
  }

  let email: string;
  try {
    email = await verifyToken(token);
  } catch {
    throw new ApiError(401, "unauthorized");
  }

  const sql = await getDb();
  const rows = await sql`SELECT * FROM users WHERE email = ${email} LIMIT 1`;
  if (rows.length === 0) {
    throw new ApiError(401, "unauthorized");
  }
  return mapUser(rows[0]);
}

export function handleApiError(err: unknown): NextResponse {
  if (err instanceof ApiError) {
    return NextResponse.json({ error: err.message, message: err.message }, { status: err.status });
  }
  console.error("[API Error]", err);
  const message = err instanceof Error ? err.message : "Internal server error";
  return NextResponse.json({ error: message, message }, { status: 500 });
}
