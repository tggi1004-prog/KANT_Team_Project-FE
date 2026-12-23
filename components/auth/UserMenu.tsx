// Next.js의 페이지 이동을 위한 Link 컴포넌트
import Link from "next/link";

// 현재 브라우저의 로그인 세션을 종료하는 서버 액션

// 현재 로그인한 회원 정보를 조회하는 공통 함수
import { getCurrentUser } from "@/lib/auth";

// 서버에서 로그인 상태를 확인하고 회원 메뉴를 표시하는 컴포넌트
import { io } from "next/cache";
import { logout } from "@/app/(users)/login/action";

export default async function UserMenu() {
  await io();

  // 로그인한 회원이면 회원 정보 객체를 반환하고,
  // 비로그인 또는 탈퇴 회원이면 null 반환
  const member = await getCurrentUser();

  return (
    // 회원 메뉴를 가로로 배치하고 접근성을 위해 aria-label 지정
    <nav
      aria-label="회원 메뉴"
      className="flex items-center text-sm font-medium"
    >
      {/* 삼항 연산자를 사용하여 로그인 상태에 따라 조건부 렌더링 */}
      {member ? (
        <>
          {/* 로그인 상태일 경우 마이페이지 이동 링크 표시 */}
          <Link
            href="/mypage"
            className="rounded-lg px-2 py-2 text-foreground transition-colors hover:bg-muted sm:px-3"
          >
            내 정보
          </Link>

          {/* form 제출 시 logout 서버 액션 실행 */}
          {/* 현재 브라우저의 로그인 세션을 종료하고 로그인 페이지로 이동 */}
          <form action={logout}>
            <button
              type="submit"
              className="rounded-lg px-2 py-2 text-foreground transition-colors hover:bg-muted sm:px-3 cursor-pointer"
            >
              로그아웃
            </button>
          </form>
        </>
      ) : (
        // 비로그인 상태일 경우 로그인 페이지 이동 링크 표시
        <Link
          href="/login"
          className="rounded-lg px-2 py-2 text-foreground transition-colors hover:bg-muted sm:px-3"
        >
          로그인
        </Link>
      )}
    </nav>
  );
}
