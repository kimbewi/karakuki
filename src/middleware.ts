import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const userAgent = request.headers.get('user-agent') || '';
  
  const isMobile = /mobile|android|iphone|ipad|phone/i.test(userAgent);

  const path = request.nextUrl.pathname;

  if (isMobile && (path === '/' || path === '/tv')) {
    return NextResponse.redirect(new URL('/remote', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/tv'],
};