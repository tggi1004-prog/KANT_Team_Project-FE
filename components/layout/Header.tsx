import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import AdminMenu from "@/components/auth/AdminMenu";
import UserMenu from "@/components/auth/UserMenu";
import styles from "./Header.module.css";

const NAV = [
  { href: "/products", label: "상품" },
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

        <div className="flex items-center whitespace-nowrap">
          <nav
            aria-label="주 메뉴"
            className="flex items-center text-sm font-medium"
          >
            {/* 관리자 메뉴 */}
            <Suspense fallback={null}>
              <AdminMenu />
            </Suspense>

            {/* 패키지 메뉴 */}
            <Link
              href="/packages"
              className={`${styles.menuLink} flex items-center rounded-lg px-2 py-1.5 transition-colors hover:bg-muted sm:px-3 sm:py-1`}
            >
              <span className="block -translate-y-0.5 sm:-translate-y-0.75">
                <Image
                  src="/images/packages/menu.webp"
                  alt="자취꿀템 추천 패키지"
                  width={400}
                  height={168}
                  sizes="80px"
                  className={`${styles.menuArt} h-6 w-auto sm:h-7`}
                />
              </span>
            </Link>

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
