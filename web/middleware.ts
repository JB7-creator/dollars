// ============================================================================
// MIDDLEWARE — session refresh + route protection.
// ============================================================================
// Refreshes the Supabase session cookie on every match and bounces signed-out
// visitors away from the app. API routes additionally call requireUser() —
// the middleware is UX (redirects), requireUser() is the security gate.
// ============================================================================
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_PATHS = ["/login", "/auth"];

export async function middleware(request: NextRequest) {
  const url = SUPA_URL();
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";
  let response = NextResponse.next({ request });

  if (!url || !anon) return response; // health route reports the missing config

  // API routes NEVER redirect: each route's requireUser() returns a proper 401
  // JSON. A middleware redirect here would turn fetch() 401s into confusing
  // 200-HTML / 405 responses.
  if (request.nextUrl.pathname.startsWith("/api/")) return response;

  const isPublic = PUBLIC_PATHS.some((p) => request.nextUrl.pathname.startsWith(p));

  const sb = createServerClient(url, anon, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const { data } = await sb.auth.getUser();
  const signedIn = Boolean(data?.user);

  if (!signedIn && !isPublic) {
    const redirect = request.nextUrl.clone();
    redirect.pathname = "/login";
    redirect.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(redirect);
  }
  if (signedIn && request.nextUrl.pathname === "/login") {
    const redirect = request.nextUrl.clone();
    redirect.pathname = "/";
    redirect.search = "";
    return NextResponse.redirect(redirect);
  }
  return response;
}

function SUPA_URL(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|gif|webp|ico)$).*)"],
};
