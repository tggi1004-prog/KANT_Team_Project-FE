"use server";

import { createSupabaseClient } from "@/lib/supabase";
import { redirect } from "next/navigation";

const MIN_PASSWORD_LENGTH = 8;

export async function createMember(
  _prev: string,
  formData: FormData,
): Promise<string> {
  // 누락된 필드와 파일은 빈 값으로 처리하고 비밀번호의 공백은 보존한다.
  const getText = (key: string) => {
    const value = formData.get(key);
    return typeof value === "string" ? value : "";
  };
  const nickname = getText("nickname").trim();
  const email = getText("email").trim().toLowerCase();
  const pwd = getText("pwd");
  const pwdConfirm = getText("pwdConfirm");

  if (!nickname || !email || !pwd || !pwdConfirm) {
    return "닉네임, 이메일, 비밀번호, 비밀번호 확인을 입력하세요.";
  }

  if (Array.from(nickname).length > 20) {
    return "닉네임은 20자 이내로 입력하세요.";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "올바른 이메일 형식을 입력하세요.";
  }

  if (Array.from(pwd).length < MIN_PASSWORD_LENGTH) {
    return `비밀번호는 ${MIN_PASSWORD_LENGTH}자 이상 입력하세요.`;
  }

  if (pwd !== pwdConfirm) {
    return "비밀번호가 일치하지 않습니다.";
  }

  try {
    const supabase = await createSupabaseClient();
    // 가입 트리거가 인증 메타데이터의 닉네임으로 프로필을 생성한다.
    const { data, error } = await supabase.auth.signUp({
      email,
      password: pwd,
      options: { data: { nickname } },
    });

    if (error?.code === "user_already_exists" || error?.code === "email_exists") {
      return "이미 가입된 이메일입니다.";
    }
    if (error?.code === "weak_password") {
      return "더 강한 비밀번호를 사용해 주세요.";
    }
    if (error) return "회원가입에 실패했습니다.";

    if (!data.session) {
      return "이메일을 확인해 회원가입 인증을 진행해 주세요.";
    }
  } catch {
    return "회원가입에 실패했습니다.";
  }

  redirect("/login");
}
