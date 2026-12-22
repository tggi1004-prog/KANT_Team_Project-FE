import Link from "next/link";
import { logout } from "@/app/login/action";
import { getCurrentUser } from "@/lib/auth";

// 서버에서 현재 회원을 조회해 로그인 상태에 맞는 메뉴를 표시함
export default async function UserMenu() {
  const member = await getCurrentUser();

  return (
    <nav aria-label="회원 메뉴" className="flex items-center gap-4 text-sm">
      {member ? (
        <>
          <Link href="/mypage" className="hover:underline">
            내 정보
          </Link>
          {/* 서버에서 현재 브라우저의 세션을 종료함 */}
          <form action={logout}>
            <button type="submit" className="cursor-pointer hover:underline">
              로그아웃
            </button>
          </form>
        </>
      ) : (
        <Link href="/login" className="hover:underline">
          로그인
        </Link>
      )}
    </nav>
  );
}
