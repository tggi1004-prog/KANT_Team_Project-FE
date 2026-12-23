"use server";

import { createSupabaseClient } from "@/lib/supabase";
import { getMember } from "@/lib/members";
import { redirect } from "next/navigation";

export async function login(
  _prev: string,
  formData: FormData,
): Promise<string> {
  const rawEmail = formData.get("email");
  const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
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

  redirect("/");
}

// 현재 브라우저의 세션 종료
export async function logout() {
  const supabase = await createSupabaseClient();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) throw new Error("로그아웃에 실패했습니다.");
  redirect("/login");
}
