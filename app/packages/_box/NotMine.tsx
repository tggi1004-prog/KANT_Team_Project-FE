"use client";

import Link from "next/link";
import { useBox } from "./BoxContext";
import { boxLinkClass } from "./ui";

export function NotMine({ id, loggedIn }: { id: string; loggedIn: boolean }) {
  const { paths } = useBox();
  return (
    <div className="mx-auto max-w-md space-y-6 py-16 text-center">
      <div className="space-y-2">
        <h1 className="font-title text-2xl">내가 싼 상자만 다시 쌀 수 있어요</h1>
        <p className="text-sm text-muted-foreground">
          {loggedIn ? "다른 사람의 상자는 열어 보고 물건을 빼 보는 것까지 할 수 있어요." : "작성자라면 로그인한 뒤 다시 열어 주세요."}
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Link href={paths.detail(id)} className={boxLinkClass("primary")}>
          상자 열어 보기
        </Link>
        {!loggedIn && (
          <Link href="/login" className={boxLinkClass("soft")}>
            로그인
          </Link>
        )}
      </div>
    </div>
  );
}
