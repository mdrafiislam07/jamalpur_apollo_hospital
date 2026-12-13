import { NextResponse } from 'next/server';

export function middleware(req) {
  const { pathname } = req.nextUrl;
  const code = process.env.ADMIN_LOGIN_CODE;

  // secret path dile login page dekhabe, URL bodlabe na
  if (code && pathname === `/${code}`) {
    return NextResponse.rewrite(new URL('/login', req.url));
  }

  // direct /login ba /register dile 404
  if (/^\/(login|register)(\/|$)/.test(pathname)) {
    return NextResponse.rewrite(new URL('/_no/such/page', req.url));
  }

  return NextResponse.next();
}

export const config = { matcher: ['/((?!_next|api|favicon).*)'] };