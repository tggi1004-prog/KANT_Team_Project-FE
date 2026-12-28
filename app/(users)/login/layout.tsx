import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Suspense } from "react";

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <p role="status" className="p-8 text-center">
          로그인 상태를 확인하는 중…
        </p>
      }
    >
      <GuestOnly>{children}</GuestOnly>
    </Suspense>
  );
}

// 로그인 상태 확인이 끝날 때까지 위의 로딩 문구를 표시한다.
async function GuestOnly({ children }: { children: React.ReactNode }) {
  // 현재 로그인한 회원 정보 조회
  const member = await getCurrentUser();

  // 이미 로그인한 회원이면 홈으로 이동
  if (member) {
    redirect("/");
  }

  // 비로그인 상태라면 로그인 화면 표시
  return children;
}
