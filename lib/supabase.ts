// 인증 쿠키를 다루는 모듈이 클라이언트 번들에 포함되지 않도록 한다.
import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// 서버에서 사용할 Supabase 클라이언트 생성
export async function createSupabaseClient() {
  // 다른 사용자의 세션이 섞이지 않도록 요청마다 쿠키 저장소를 가져온다.
  const cookieStore = await cookies();

  // 프로젝트 주소와 공개 키로 연결하고, 사용자 인증에는 아래 쿠키를 사용한다.
  return createServerClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        // 저장된 쿠키 조회
        getAll() {
          return cookieStore.getAll();
        },

        // 로그인 세션 쿠키 저장
        setAll(cookiesToSet) {
          try {
            // 세션이 여러 쿠키로 나뉠 수 있어 각 쿠키의 만료 시간과 경로 옵션까지 함께 저장한다.
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // 읽기 전용 렌더링 중 필요한 세션 갱신은 proxy.ts에서 응답 쿠키에 반영한다.
            // Server Component에서는 쿠키 변경 불가
          }
        },
      },
    },
  );
}
