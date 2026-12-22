import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import UserMenu from "@/components/auth/UserMenu";

const NAV = [
  { href: "/products", label: "상품" },
  { href: "/search", label: "검색" },
  { href: "/cart", label: "장바구니" }, // CartBadge가 완성되면 이 링크 옆에 붙여요
];

export default function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4">
        <Link href="/" className="shrink-0">
          <Image
            src="/images/logo/logo-header.png"
            alt="방한칸 홈"
            width={584}
            height={317}
            sizes="96px"
            loading="eager"
            className="h-10 w-auto sm:h-12"
          />
        </Link>
        <div className="flex items-center gap-2 whitespace-nowrap sm:gap-4">
          <nav
            aria-label="주 메뉴"
            className="flex items-center text-sm font-medium sm:gap-1"
          >
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-2 py-2 text-foreground transition-colors hover:bg-muted sm:px-3"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          {/* 로그인 정보를 읽는 동안에는 같은 너비의 빈 자리를 보여 줍니다. */}
          <Suspense fallback={<div className="w-10" />}>
            <UserMenu />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
