import { AXIOS_TIMEOUT_MS, COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import type { Express, Request, Response } from "express";
import { SignJWT } from "jose";
import { upsertUser } from "../db";
import { getSessionCookieOptions } from "./cookies";
import { ENV } from "./env";

type ExchangeTokenResponse = {
  accessToken?: string;
  access_token?: string;
};

type UserInfoResponse = {
  email?: string | null;
  loginMethod?: string | null;
  name?: string | null;
  openId?: string;
  platform?: string | null;
  platforms?: unknown;
};

const EXCHANGE_TOKEN_PATH = "/webdev.v1.WebDevAuthPublicService/ExchangeToken";
const GET_USER_INFO_PATH = "/webdev.v1.WebDevAuthPublicService/GetUserInfo";

function getQueryParam(req: Request, key: string): string | undefined {
  const value = req.query[key];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function decodeRedirectUri(state: string): string {
  return Buffer.from(state, "base64").toString("utf8");
}

function getRedirectTarget(state: string): string {
  try {
    return new URL("/", decodeRedirectUri(state)).toString();
  } catch {
    return "/";
  }
}

function getLoginMethod(userInfo: UserInfoResponse): string | null {
  if (userInfo.loginMethod) return userInfo.loginMethod;
  if (userInfo.platform) return userInfo.platform;
  if (!Array.isArray(userInfo.platforms)) return null;

  const platforms = new Set(
    userInfo.platforms.filter((platform): platform is string => typeof platform === "string"),
  );
  if (platforms.has("REGISTERED_PLATFORM_EMAIL")) return "email";
  if (platforms.has("REGISTERED_PLATFORM_GOOGLE")) return "google";
  if (platforms.has("REGISTERED_PLATFORM_APPLE")) return "apple";
  if (platforms.has("REGISTERED_PLATFORM_MICROSOFT")) return "microsoft";
  if (platforms.has("REGISTERED_PLATFORM_GITHUB")) return "github";

  return Array.from(platforms)[0]?.toLowerCase() ?? null;
}

async function postOAuthJson<T>(path: string, payload: unknown): Promise<T> {
  if (!ENV.oauthServerUrl) {
    throw new Error("OAUTH_SERVER_URL is not configured");
  }

  const response = await fetch(new URL(path, ENV.oauthServerUrl).toString(), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(AXIOS_TIMEOUT_MS),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => response.statusText);
    throw new Error(`OAuth request failed (${response.status}): ${detail}`);
  }

  return response.json() as Promise<T>;
}

async function createSessionToken(openId: string, name: string): Promise<string> {
  if (!ENV.appId) {
    throw new Error("VITE_APP_ID is not configured");
  }
  if (!ENV.jwtSecret) {
    throw new Error("JWT_SECRET is not configured");
  }

  const expiresAt = Math.floor((Date.now() + ONE_YEAR_MS) / 1000);
  const secret = new TextEncoder().encode(ENV.jwtSecret);

  return new SignJWT({
    appId: ENV.appId,
    name,
    openId,
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(openId)
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(secret);
}

export function registerOAuthRoutes(app: Express) {
  app.get("/api/oauth/callback", async (req: Request, res: Response) => {
    const code = getQueryParam(req, "code");
    const state = getQueryParam(req, "state");

    if (!code || !state) {
      res.status(400).json({ error: "code and state are required" });
      return;
    }

    try {
      const redirectUri = decodeRedirectUri(state);
      const token = await postOAuthJson<ExchangeTokenResponse>(EXCHANGE_TOKEN_PATH, {
        clientId: ENV.appId,
        code,
        grantType: "authorization_code",
        redirectUri,
      });
      const accessToken = token.accessToken ?? token.access_token;
      if (!accessToken) {
        res.status(502).json({ error: "OAuth server returned no access token" });
        return;
      }

      const userInfo = await postOAuthJson<UserInfoResponse>(GET_USER_INFO_PATH, {
        accessToken,
      });
      if (!userInfo.openId) {
        res.status(502).json({ error: "OAuth server returned no openId" });
        return;
      }

      await upsertUser({
        email: userInfo.email ?? null,
        lastSignedIn: new Date(),
        loginMethod: getLoginMethod(userInfo),
        name: userInfo.name ?? null,
        openId: userInfo.openId,
      });

      const sessionToken = await createSessionToken(userInfo.openId, userInfo.name ?? "");
      res.cookie(COOKIE_NAME, sessionToken, getSessionCookieOptions(req));
      res.redirect(302, getRedirectTarget(state));
    } catch (error) {
      console.error("[OAuth] Callback failed:", error);
      res.status(500).json({ error: "OAuth callback failed" });
    }
  });
}
