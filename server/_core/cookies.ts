import type { CookieOptions, Request } from "express";
import { ONE_YEAR_MS } from "@shared/const";

function forwardedProtoIsHttps(header: string | string[] | undefined): boolean {
  if (!header) return false;
  const value = Array.isArray(header) ? header.join(",") : header;
  return value
    .split(",")
    .map((part) => part.trim())
    .includes("https");
}

export function getSessionCookieOptions(
  req?: Pick<Request, "headers" | "protocol">,
): CookieOptions {
  const secure =
    process.env.NODE_ENV === "production" ||
    req?.protocol === "https" ||
    forwardedProtoIsHttps(req?.headers["x-forwarded-proto"]);

  return {
    httpOnly: true,
    maxAge: ONE_YEAR_MS,
    path: "/",
    sameSite: secure ? "none" : "lax",
    secure,
  };
}
