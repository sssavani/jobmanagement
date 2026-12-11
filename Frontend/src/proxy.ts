import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const token = request.cookies.get('jms_access_token')?.value;
  const path = request.nextUrl.pathname;

  const isAuthRoute = path === '/login';
  const isAdmin = path.startsWith('/admin');
  const isEmployee = path.startsWith('/employee');
  const isTaskManager = path.startsWith('/task-manager');

  if ((isAdmin || isEmployee || isTaskManager) && !token) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('next', path);
    return NextResponse.redirect(url);
  }

  if (isAuthRoute && token) {
    const url = request.nextUrl.clone();
    url.pathname = '/';
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/employee/:path*', '/task-manager/:path*', '/login'],
};
