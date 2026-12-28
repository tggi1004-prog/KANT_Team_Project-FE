import LoginLink from "./LoginLink";
import Link from "next/link";
import { io } from "next/cache";
import { logout } from "@/app/(users)/login/action";
import { getCurrentUser } from "@/lib/auth";
import AccountPopover from "./AccountPopover";
import CartReset from "./CartReset";

const itemStyle =
  "block w-full cursor-pointer rounded-lg px-3 py-3 text-left transition-colors hover:bg-muted sm:w-auto sm:py-2";

// 로그인 상태에 맞는 회원 메뉴. 로그인 정보를 읽으므로 사용처에서 Suspense로 감싸야 함
export default async function UserMenu() {
  await io();
  const member = await getCurrentUser();

  const items = member ? (
    <>
      {/* 관리자에게는 관리자 페이지를, 일반 회원에게는 내 정보로 가는 닉네임을 보여 준다. */}
      {member.role === "admin" ? (
        <Link
          href="/admin"
          className={`${itemStyle} font-semibold text-secondary sm:hidden`}
        >
          관리자 페이지
        </Link>
      ) : (
        <Link href="/mypage" className={`${itemStyle} text-primary`}>
          {member.nickname} 님
        </Link>
      )}
      <form action={logout}>
        <button type="submit" className={itemStyle}>
          로그아웃
        </button>
      </form>
    </>
  ) : (
    <>
      <LoginLink className={itemStyle} />
      <Link href="/signup" className={itemStyle}>
        회원가입
      </Link>
    </>
  );

  return (
    <nav aria-label="회원 메뉴" className="text-sm font-medium">
      {/* 로그인과 로그아웃 모두 감지하도록 조건문 밖에 둔다. */}
      <CartReset userId={member?.id ?? null} />

      <div className="hidden items-center sm:flex">{items}</div>
      {/* 좁은 화면에서는 아이콘 하나로 접는다. 로그인 상태가 바뀌면 key가 달라져 닫힌다. */}
      <div className="sm:hidden">
        <AccountPopover key={member?.id ?? "guest"}>{items}</AccountPopover>
      </div>
    </nav>
  );
}
