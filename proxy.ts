import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// 페이지가 렌더링되기 전에 인증 상태를 확인하고 요청과 응답에 세션 변경을 반영한다.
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
          // 인증 응답에 포함된 캐시 정책을 최종 응답에도 전달한다.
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
  // 경로 구분자까지 검사해 /cart로 시작하는 다른 이름의 페이지가 차단되지 않게 한다.
  const requiresLogin =
    /^\/(cart|checkout|mypage)(\/|$)/.test(path) ||
    /^\/orders\/[^/]+\/complete\/?$/.test(path);

  // 로그인 화면으로 보낼 때는 303을 사용해 원래 요청의 POST 본문을 다시 전송하지 않는다.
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

// matcher는 프록시 실행 범위이고, 로그인 필요 여부는 requiresLogin에서 결정한다.
export const config = {
  matcher: [
    // 정적 리소스는 기본적으로 제외하고 아래 회원 전용 경로는 하위 주소까지 포함한다.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2?)$).*)",
    "/cart/:path*",
    "/checkout/:path*",
    "/mypage/:path*",
  ],
};
