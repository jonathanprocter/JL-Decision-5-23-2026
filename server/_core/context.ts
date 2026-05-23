import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { jwtVerify, type JWTPayload } from "jose";
import { parse } from "cookie";
import { COOKIE_NAME } from "@shared/const";
import { getUserByOpenId } from "../db";
import type { User } from "../../drizzle/schema";
import { ENV } from "./env";

type SessionPayload = JWTPayload & {
  email?: string | null;
  loginMethod?: string | null;
  name?: string | null;
  openId?: string;
  role?: User["role"];
  user?: Partial<User>;
  userId?: number;
};

export type AuthenticatedUser = User;

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user?: AuthenticatedUser;
};

function toDate(value: unknown, fallback: Date | null = null): Date | null {
  if (value instanceof Date) return value;
  if (typeof value === "string" || typeof value === "number") {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date;
  }
  return fallback;
}

function userFromPayload(payload: SessionPayload): AuthenticatedUser | undefined {
  const openId = payload.user?.openId ?? payload.openId ?? payload.sub;
  if (!openId) return undefined;

  const now = new Date();
  return {
    id: payload.user?.id ?? payload.userId ?? 0,
    openId,
    email: payload.user?.email ?? payload.email ?? null,
    name: payload.user?.name ?? payload.name ?? null,
    loginMethod: payload.user?.loginMethod ?? payload.loginMethod ?? "oauth",
    role:
      payload.user?.role ??
      payload.role ??
      (ENV.ownerOpenId && openId === ENV.ownerOpenId ? "admin" : "user"),
    createdAt: toDate(payload.user?.createdAt, now) ?? now,
    updatedAt: toDate(payload.user?.updatedAt, now) ?? now,
    lastSignedIn: toDate(payload.user?.lastSignedIn, now),
  };
}

async function getUserFromRequest(
  req: CreateExpressContextOptions["req"],
): Promise<AuthenticatedUser | undefined> {
  const rawCookie = req.headers.cookie;
  const sessionToken = rawCookie ? parse(rawCookie)[COOKIE_NAME] : undefined;
  if (!sessionToken || !ENV.jwtSecret) return undefined;

  try {
    const secret = new TextEncoder().encode(ENV.jwtSecret);
    const { payload } = await jwtVerify<SessionPayload>(sessionToken, secret);
    const payloadUser = userFromPayload(payload);

    if (payloadUser?.openId) {
      const storedUser = await getUserByOpenId(payloadUser.openId);
      if (storedUser) return storedUser;
    }

    return payloadUser;
  } catch {
    return undefined;
  }
}

export async function createContext({
  req,
  res,
}: CreateExpressContextOptions): Promise<TrpcContext> {
  return {
    req,
    res,
    user: await getUserFromRequest(req),
  };
}
