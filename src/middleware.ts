import { NextResponse, type NextRequest } from 'next/server';

/**
 * First line of defence: pages that need an account are only rendered when a
 * session cookie is present. The pages themselves still verify the session
 * against the database, so this never grants access, it only short-circuits
 * anonymous traffic before any page work starts.
 */
const PROTECTED = ['/home', '/subjects', '/exams', '/library', '/videos', '/me', '/settings', '/admin', '/notifications', '/search'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const needsAuth = PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (!needsAuth) return NextResponse.next();

  if (request.cookies.get('c1_session')?.value) return NextResponse.next();

  // The login screen is the root page; it picks the session up from the cookie.
  const url = request.nextUrl.clone();
  url.pathname = '/';
  url.search = '';
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/home/:path*', '/subjects/:path*', '/exams/:path*', '/library/:path*', '/videos/:path*', '/me/:path*', '/settings/:path*', '/admin/:path*', '/notifications/:path*', '/search/:path*'],
};
