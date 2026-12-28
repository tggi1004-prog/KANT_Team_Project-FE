"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

// 패키지와 공간 배치 도구의 안내 문구는 유지하고 현재 경로와 검색 조건을 전달한다.
export default function LoginLink({
  className,
  children = "로그인",
}: {
  className?: string;
  children?: ReactNode;
}) {
  const pathname = usePathname();

  const searchParams = useSearchParams();

  const query = searchParams.toString();

  const currentPath = query ? `${pathname}?${query}` : pathname;

  return (
    <Link
      href={{
        pathname: "/login",
        query: { next: currentPath },
      }}
      className={className}
    >
      {children}
    </Link>
  );
}
