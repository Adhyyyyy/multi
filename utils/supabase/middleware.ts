import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const createClient = async (request: NextRequest) => {
  let supabaseResponse = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(
    supabaseUrl!,
    supabaseKey!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    },
  );

  // Refresh auth token session
  const { data: userData } = await supabase.auth.getUser();
  const pathname = request.nextUrl.pathname;

  // Enforce route protection & RBAC on /caregiver/* (FR-AUT-01, FR-AUT-03)
  if (pathname.startsWith("/caregiver")) {
    const demoRole = request.cookies.get("echomind_demo_role")?.value;
    const isAuthorized = Boolean(userData?.user) || Boolean(demoRole);

    if (!isAuthorized) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/auth/login";
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Healthcare Provider role is read-only (cannot upload memories or enroll faces)
    if (
      demoRole === "viewer_healthcare" &&
      (pathname.startsWith("/caregiver/memories/new") ||
        pathname.startsWith("/caregiver/entities/enroll"))
    ) {
      const analyticsUrl = request.nextUrl.clone();
      analyticsUrl.pathname = "/caregiver/analytics";
      analyticsUrl.searchParams.set("restricted", "readonly");
      return NextResponse.redirect(analyticsUrl);
    }
  }

  return supabaseResponse;
};
