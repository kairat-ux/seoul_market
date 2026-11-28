import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, isLocale } from "./i18n/config";

const SESSION_COOKIE = "sm_session";
const LOCALE_COOKIE = "sm_locale";
const PROTECTED_SECTIONS = ["account"];

function loginRedirect(request: NextRequest, locale: string): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}/login`;
  url.search = `?next=${encodeURIComponent(request.nextUrl.pathname + request.nextUrl.search)}`;
  return NextResponse.redirect(url);
}

/**
 * 1) Adds the locale prefix to bare paths. 2) Optimistically sends visitors without a session
 * cookie to the login page. Real authorization happens on the server for every page and action.
 */
export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const hasSession = request.cookies.has(SESSION_COOKIE);
  const preferred = request.cookies.get(LOCALE_COOKIE)?.value;
  const fallbackLocale = isLocale(preferred) ? preferred : DEFAULT_LOCALE;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return hasSession ? NextResponse.next() : loginRedirect(request, fallbackLocale);
  }

  const [, first, section] = pathname.split("/");
  if (!isLocale(first)) {
    const url = request.nextUrl.clone();
    url.pathname = `/${fallbackLocale}${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(url);
  }

  if (PROTECTED_SECTIONS.includes(section) && !hasSession) {
    return loginRedirect(request, first);
  }

  const response = NextResponse.next();
  if (preferred !== first) {
    response.cookies.set(LOCALE_COOKIE, first, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  }
  return response;
}

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
