import { NextResponse, type NextRequest } from 'next/server';

const COOKIE = 'pirma_token';

/** Presence-only gate: the API verifies the token. /login is never redirected, so a stale cookie cannot loop. */
export function proxy(req: NextRequest): NextResponse {
  const { pathname, search } = req.nextUrl;
  if (pathname === '/login' || req.cookies.has(COOKIE)) return NextResponse.next();

  const url = req.nextUrl.clone();
  url.pathname = '/login';
  url.search = `?next=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/((?!_next/|favicon.ico|sw.js|.*\\..*).*)'],
};
