import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import UserMenu from "@/components/auth/UserMenu";
import styles from "./Header.module.css";
import AdminLink from "@/components/auth/AdminLink";

export default function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 text-sm font-medium whitespace-nowrap">
        {/* 왼쪽: 둘러보기 */}
        <div className="flex items-center gap-1 sm:gap-3">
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

          <nav aria-label="주 메뉴" className="flex items-center">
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
            <Link
              href="/products"
              className="rounded-lg px-2 py-2 transition-colors hover:bg-muted sm:px-3"
            >
              쇼핑
            </Link>
          </nav>
        </div>

        {/* 오른쪽: 장바구니와 회원 메뉴 */}
        <div className="flex items-center">
          {/* CartBadge가 완성되면 이 링크 옆에 붙여요 */}
          <Suspense fallback={null}>
            <AdminLink />
          </Suspense>
          <Link
            href="/cart"
            className="grid size-11 place-items-center rounded-lg transition-colors hover:bg-muted sm:block sm:size-auto sm:px-3 sm:py-2"
          >
            <ShoppingCart size={22} aria-hidden="true" className="sm:hidden" />
            <span className="max-sm:sr-only">장바구니</span>
          </Link>
          {/* 로그인 정보를 읽는 동안에는 비슷한 너비의 빈 자리를 보여 줍니다. */}
          <Suspense fallback={<div className="w-11 sm:w-36" />}>
            <UserMenu />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
