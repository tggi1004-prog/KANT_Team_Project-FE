import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// 서버에서 사용할 Supabase 클라이언트 생성
export async function createSupabaseClient() {
  const cookieStore = await cookies();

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
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Server Component에서는 쿠키 변경 불가
          }
        },
      },
    },
  );
}
