import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 현재 로그인한 회원 정보 조회
  const member = await getCurrentUser();

  // 이미 로그인한 회원이면 홈으로 이동
  if (member) {
    redirect("/");
  }

  // 비로그인 상태라면 로그인 화면 표시
  return children;
}
