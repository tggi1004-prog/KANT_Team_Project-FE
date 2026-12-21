"use server";

export async function login(
  _prev: string,
  formData: FormData,
): Promise<string> {
  const email = String(formData.get("email")).trim();
  const pwd = String(formData.get("pwd")).trim();
  if (!email || !pwd) {
    return "이메일과 비밀번호를 입력하세요.";
  }

  return "";
}
