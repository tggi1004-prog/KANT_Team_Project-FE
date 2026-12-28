"use server";

import { createSupabaseClient } from "@/lib/supabase";
import { getMember } from "@/lib/members";
import { redirect } from "next/navigation";

export async function login(
  _prev: string,
  formData: FormData,
): Promise<string> {
  const rawEmail = formData.get("email");
  const email =
    typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
  const pwd = formData.get("pwd");

  // 기존 계정에는 가입 시점의 비밀번호를 공백까지 그대로 전달한다.
  if (!email || typeof pwd !== "string" || !pwd) {
    return "이메일과 비밀번호를 입력하세요.";
  }

  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: pwd,
  });

  if (error) {
    return "이메일 또는 비밀번호를 확인하세요.";
  }

  // 탈퇴 후에도 인증 계정이 남으므로 활성 프로필을 확인한다.
  const member = await getMember(data.user.id);
  if (!member || member.deleted_at) {
    await supabase.auth.signOut({ scope: "local" });
    return "이용할 수 없는 계정입니다.";
  }

  const next = formData.get("next");

  let redirectPath = "/";

  if (
    typeof next === "string" &&
    next.startsWith("/") &&
    !next.startsWith("//") &&
    !next.includes("\\") &&
    !/[\r\n\t]/.test(next)
  ) {
    try {
      // 내부 경로 검증
      const base = "https://internal.invalid";
      const url = new URL(next, base);

      // 복귀를 허용하는 페이지 검사
      if (
        url.origin === base &&
        (/^\/(products|packages|search|cart|checkout|mypage|room)(\/|$)/.test(
          url.pathname,
        ) ||
          /^\/orders\/[^/]+\/complete\/?$/.test(url.pathname))
      ) {
        // 기존 주소와 검색 조건 유지
        redirectPath = url.pathname + url.search;
      }
    } catch {
      redirectPath = "/";
    }
  }

  // 로그인 성공 후 이전 페이지 복귀
  redirect(redirectPath);
}

// 현재 브라우저의 세션 종료
export async function logout() {
  const supabase = await createSupabaseClient();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) throw new Error("로그아웃에 실패했습니다.");
  redirect("/");
}
