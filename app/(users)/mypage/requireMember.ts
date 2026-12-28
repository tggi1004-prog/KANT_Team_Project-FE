import "server-only";
import { redirect } from "next/navigation";
import { getCurrentAccount } from "@/lib/auth";

// 직접 주소를 입력하거나 서버 액션을 호출해도 일반 회원만 마이페이지를 이용한다.
export async function requireMyPageAccount() {
  const account = await getCurrentAccount();
  if (!account) redirect("/login");
  if (account.member.role === "admin") redirect("/admin");
  return account;
}
