"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Box, Heart, UserRound, UserRoundPen } from "lucide-react";

// 내 주문은 마이페이지의 기본 경로다. 회원 탈퇴는 일반 메뉴와 분리해 아래에 표시한다.
const menus = [
  { href: "/mypage", label: "내 주문", icon: Box },
  { href: "/mypage/likes", label: "찜 목록", icon: Heart },
  { href: "/mypage/profile", label: "내 정보 수정", icon: UserRoundPen },
];

export default function Sidebar({ nickname, email }: { nickname: string; email?: string }) {
  const path = usePathname();
  // 주문 상세에서도 내 주문 메뉴를 선택 상태로 유지한다.
  const active = path.startsWith("/mypage/orders") ? "/mypage" : path;
  return (
    <aside className="min-w-0">
      <div className="flex items-center gap-3 border-b border-border pb-5">
        <UserRound aria-hidden className="size-11 shrink-0 rounded-full bg-muted p-2.5" />
        <div className="min-w-0">
          <p className="font-bold wrap-anywhere">{nickname}</p>
          <p className="text-xs text-muted-foreground wrap-anywhere">{email}</p>
        </div>
      </div>
      <nav aria-label="마이페이지" className="mt-4 grid grid-cols-3 gap-1 text-sm md:grid-cols-1">
        {menus.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={active === href ? "page" : undefined}
            className="flex flex-col items-center justify-center gap-2 rounded-lg px-1 py-3 font-semibold hover:bg-muted aria-[current=page]:bg-foreground aria-[current=page]:text-background md:flex-row md:justify-start md:gap-3 md:px-4"
          >
            <Icon size={17} aria-hidden />
            {label}
          </Link>
        ))}
      </nav>
      <div className="mt-4 px-2 text-xs text-muted-foreground md:mt-8">
        <Link
          href="/mypage/withdraw"
          aria-current={active === "/mypage/withdraw" ? "page" : undefined}
          className="underline underline-offset-4 hover:text-destructive aria-[current=page]:text-destructive"
        >
          회원 탈퇴
        </Link>
        {/* 팀 논의 후 활성화: 회원 탈퇴와 별개로 본인 계정을 일시 정지한다.
        <Link href="/mypage/deactivate" className="underline underline-offset-4">
          계정 비활성화
        </Link>
        */}
      </div>
    </aside>
  );
}
