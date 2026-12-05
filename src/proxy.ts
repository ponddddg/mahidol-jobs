import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { ROLE_HOME } from "@/lib/roles";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/env";
import type { UserRole } from "@/lib/types";

/** The only pages reachable without signing in. Everything else requires a session. */
const PUBLIC = ["/login", "/signup", "/forgot-password", "/auth/callback", "/auth/reset"];
/** Pages that send signed-in users to their role's home instead. */
const ROLE_ROUTED: Record<string, UserRole[]> = {
  "/": ["poster", "admin"], // students use the home page
  "/jobs": ["poster", "admin"], // posters only see their own jobs; admins work from /admin
  "/login": ["student", "poster", "admin"],
  "/signup": ["student", "poster", "admin"],
};
/** Sections only one role may enter; everyone else goes to their own home. */
const ROLE_ONLY: [prefix: string, role: UserRole][] = [
  ["/dashboard", "poster"],
  ["/me", "student"],
  ["/admin", "admin"],
];
const under = (path: string, prefix: string) => path === prefix || path.startsWith(prefix + "/");

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [key, value] of Object.entries(headers ?? {})) {
          response.headers.set(key, value);
        }
      },
    },
  });

  // Refreshes the session if it expired. Do not put code between
  // client creation and this call.
  const { data } = await supabase.auth.getClaims();

  const path = request.nextUrl.pathname;
  if (!data?.claims && !PUBLIC.some((p) => under(path, p))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = path === "/" ? "" : `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }

  const routedRoles = ROLE_ROUTED[path];
  const roleOnly = ROLE_ONLY.find(([prefix]) => under(path, prefix));
  if (data?.claims && (routedRoles || roleOnly)) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.claims.sub)
      .single<{ role: UserRole }>();
    const wrongPlace =
      profile &&
      ((routedRoles?.includes(profile.role) && ROLE_HOME[profile.role] !== path) ||
        (roleOnly && roleOnly[1] !== profile.role));
    if (profile && wrongPlace) {
      const url = request.nextUrl.clone();
      url.pathname = ROLE_HOME[profile.role];
      url.search = "";
      const redirect = NextResponse.redirect(url);
      for (const c of response.cookies.getAll()) redirect.cookies.set(c); // keep refreshed session
      return redirect;
    }
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
