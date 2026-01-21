import { NextRequest, NextResponse } from 'next/server';
import { PUBLIC_PATH } from "@/utils/constant";
import { checkTokenExpired, handleTokenExpiration, redirectToLogin } from './utils/middleware-services';

export default async function middleware(request: NextRequest): Promise<NextResponse> {
  const PUBLIC_ROUTES = Object.values(PUBLIC_PATH);
  const path = request.nextUrl.pathname;
  const token = request.cookies.get('token')?.value;

  const isPublicRoute = path.startsWith('/login') || path.startsWith('/signup');

  if (!token && !isPublicRoute) {
    return NextResponse.redirect(new URL(PUBLIC_PATH.LOGIN, request.url));
  }

  if (token) {

    try {
      const isTokenExpired = checkTokenExpired(token);
      if (isTokenExpired) return handleTokenExpiration(request);

      const userData = JSON.parse(request.cookies.get('user')?.value || '{}');

      if (!userData?.role) {
        return redirectToLogin(request);
      }

      if (PUBLIC_ROUTES.includes(path) && userData?.role) {
        return NextResponse.redirect(new URL("/", request.url));
      }


    } catch (error) {
      return redirectToLogin(request);
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/',
    '/auth/:path*',
    '/login',
    '/signup',]
};
