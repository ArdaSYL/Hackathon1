import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Session refresh + coarse role routing (ADR-002). The role here comes from user metadata
 * and only drives redirects; every page/route re-checks the authoritative `profiles.role`
 * server-side (src/lib/auth).
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet, headers) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  const path = request.nextUrl.pathname;
  const role = user?.user_metadata?.role === "teacher" ? "teacher" : user ? "student" : null;

  const redirectTo = (to: string) => {
    const r = NextResponse.redirect(new URL(to, request.url));
    response.cookies.getAll().forEach((c) => r.cookies.set(c));
    return r;
  };

  const isTeacherArea = path.startsWith("/teacher");
  const isStudentArea = path.startsWith("/student");
  if ((isTeacherArea || isStudentArea || path.startsWith("/join")) && !user) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", path + request.nextUrl.search);
    return redirectTo(login.pathname + login.search);
  }
  if (isTeacherArea && role !== "teacher") return redirectTo("/student");
  if (isStudentArea && role !== "student") return redirectTo("/teacher");
  if ((path === "/login" || path === "/signup") && user)
    return redirectTo(role === "teacher" ? "/teacher" : "/student");
  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
