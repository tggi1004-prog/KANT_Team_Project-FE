import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  // 로그인 화면으로 이동할 때도 갱신되거나 삭제된 쿠키를 전달한다.
  const updates: { name: string; value: string; options: CookieOptions }[] = [];
  const cacheHeaders = new Headers();

  const supabase = createServerClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet, headers) {
          // 이번 요청에서 서버 컴포넌트도 새 세션을 읽을 수 있게 한다.
          for (const cookie of cookiesToSet) {
            request.cookies.set(cookie.name, cookie.value);
            updates.push(cookie);
          }
          for (const [key, value] of Object.entries(headers ?? {})) {
            cacheHeaders.set(key, value);
          }
        },
      },
    },
  );

  // 토큰을 검증하고 필요하면 세션을 갱신한다.
  const { data, error } = await supabase.auth.getClaims();
  const path = request.nextUrl.pathname;
  const requiresLogin =
    /^\/(cart|checkout|mypage)(\/|$)/.test(path) ||
    /^\/orders\/[^/]+\/complete\/?$/.test(path);

  // 홈과 상품 탐색은 로그인 없이도 이용할 수 있다.
  const response =
    requiresLogin && (error || !data?.claims?.sub)
      ? NextResponse.redirect(new URL("/login", request.url), 303)
      : NextResponse.next({ request: { headers: request.headers } });

  // 다음 요청에서도 갱신된 세션을 사용하도록 브라우저에 쿠키를 보낸다.
  for (const { name, value, options } of updates) {
    response.cookies.set(name, value, options);
  }
  cacheHeaders.forEach((value, key) => response.headers.set(key, value));
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2?)$).*)",
    "/cart/:path*",
    "/checkout/:path*",
    "/mypage/:path*",
  ],
};
