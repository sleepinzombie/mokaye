/**
 * @file Gives every request its own Content Security Policy. The nonce is passed to the page in the
 * request headers, where Next.js reads it and stamps it on the scripts and styles it renders, and
 * the policy goes out on the response, whatever the route decides, including redirects and
 * refusals.
 */

import { NextResponse, type NextRequest } from "next/server";

import { contentSecurityPolicy, createNonce } from "@/lib/security/csp";

/**
 * Runs for each page and route handler, and sets the policy on the response.
 * @param request - The incoming request.
 * @returns A pass-through response that carries the policy.
 */
export const proxy = (request: NextRequest): NextResponse => {
  const nonce = createNonce();
  const policy = contentSecurityPolicy(nonce, process.env.NODE_ENV === "development");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", policy);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
};

export const config = {
  // Every path except the files Next.js builds, which have no markup to protect. The lookaheads
  // are anchored so that, say, `/favicon.ico.html` still goes through. Next.js needs this to be a
  // literal it can read at build time.
  matcher: ["/((?!_next/static/|_next/image$|favicon\\.ico$).*)"],
};
