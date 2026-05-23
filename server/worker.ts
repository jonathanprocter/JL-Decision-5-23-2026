import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { COOKIE_NAME } from "@shared/const";
import { appRouter } from "./routers";
import { getSessionCookieOptions } from "./_core/cookies";
import { applyRuntimeEnv } from "./_core/env";
import type { TrpcContext } from "./_core/context";

type AssetsBinding = {
  fetch(request: Request): Promise<Response>;
};

export interface Env {
  ASSETS: AssetsBinding;
  ANTHROPIC_API_KEY?: string;
  ANTHROPIC_MODEL?: string;
  BUILT_IN_FORGE_API_KEY?: string;
  BUILT_IN_FORGE_API_URL?: string;
  DATABASE_URL?: string;
  JWT_SECRET?: string;
  OAUTH_SERVER_URL?: string;
  OWNER_NAME?: string;
  OWNER_OPEN_ID?: string;
  VITE_APP_ID?: string;
}

type RequestShim = {
  headers: Record<string, string>;
  protocol: "http" | "https";
};

type ResponseShim = {
  clearCookie(
    name: string,
    options?: ReturnType<typeof getSessionCookieOptions>
  ): void;
};

function applyCloudflareEnv(env: Env) {
  applyRuntimeEnv({
    ANTHROPIC_API_KEY: env.ANTHROPIC_API_KEY,
    ANTHROPIC_MODEL: env.ANTHROPIC_MODEL,
    BUILT_IN_FORGE_API_KEY: env.BUILT_IN_FORGE_API_KEY,
    BUILT_IN_FORGE_API_URL: env.BUILT_IN_FORGE_API_URL,
    DATABASE_URL: env.DATABASE_URL,
    JWT_SECRET: env.JWT_SECRET,
    OAUTH_SERVER_URL: env.OAUTH_SERVER_URL,
    OWNER_NAME: env.OWNER_NAME,
    OWNER_OPEN_ID: env.OWNER_OPEN_ID,
    VITE_APP_ID: env.VITE_APP_ID,
  });
}

function requestShim(request: Request): RequestShim {
  const url = new URL(request.url);
  return {
    headers: Object.fromEntries(request.headers.entries()),
    protocol: url.protocol === "https:" ? "https" : "http",
  };
}

function clearCookieHeader(
  name: string,
  options: ReturnType<typeof getSessionCookieOptions>
): string {
  const parts = [`${name}=`, "Max-Age=0"];
  if (options.path) parts.push(`Path=${options.path}`);
  if (options.httpOnly) parts.push("HttpOnly");
  if (options.secure) parts.push("Secure");
  if (options.sameSite) parts.push(`SameSite=${options.sameSite}`);
  return parts.join("; ");
}

function contextForRequest(
  request: Request,
  responseHeaders: Headers
): TrpcContext {
  const req = requestShim(request);
  const res: ResponseShim = {
    clearCookie(name, options = getSessionCookieOptions(req as never)) {
      responseHeaders.append("set-cookie", clearCookieHeader(name, options));
    },
  };

  return {
    req: req as never,
    res: res as never,
    user: undefined,
  };
}

async function handleTrpc(request: Request, env: Env): Promise<Response> {
  applyCloudflareEnv(env);
  const responseHeaders = new Headers();
  const response = await fetchRequestHandler({
    endpoint: "/api/trpc",
    req: request,
    router: appRouter,
    createContext: () => contextForRequest(request, responseHeaders),
  });
  const finalResponse = new Response(response.body, response);
  responseHeaders.forEach((value, key) =>
    finalResponse.headers.append(key, value)
  );
  return finalResponse;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return Response.json({ ok: true });
    }

    if (url.pathname.startsWith("/api/trpc")) {
      return handleTrpc(request, env);
    }

    if (url.pathname === "/api/oauth/callback") {
      return Response.json(
        { error: "OAuth callback is only available on the Node server." },
        { status: 501 }
      );
    }

    return env.ASSETS.fetch(request);
  },
};
