"use server";
import { pool } from "@/lib/db";
import { redirect } from "next/navigation";
import { DatabaseError } from "pg";

export async function isDuplicateEmail(error: unknown): Promise<boolean> {
  return error instanceof DatabaseError && error.code === "23505";
}

export async function createMember(
  _prev: string,
  formData: FormData,
): Promise<string> {
  const nickname = String(formData.get("nickname")).trim();
  const email = String(formData.get("email")).trim();
  const pwd = String(formData.get("pwd")).trim();
  const pwdConfirm = String(formData.get("pwdConfirm")).trim();

  if (nickname.length > 20) {
    return "닉네임은 1~20자 사이로 입력하세요.";
  }

  if (!nickname || !email || !pwd || !pwdConfirm) {
    return "닉네임, 이메일, 비밀번호, 비밀번호 확인을 입력하세요.";
  }
  if (pwd !== pwdConfirm) {
    return "비밀번호가 일치하지 않습니다.";
  }
  try {
    await pool.query("INSERT INTO profiles (email, nickname) VALUES ($1, $2)", [
      email,
      nickname,
    ]);
  } catch (error) {
    if (await isDuplicateEmail(error)) {
      return "이미 가입된 이메일입니다.";
    }
    console.error(error);
    return "회원가입에 실패했습니다.";
  }

  redirect("/login");
}
