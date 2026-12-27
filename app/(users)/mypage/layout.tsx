import { Suspense, type ReactNode } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentAccount } from "@/lib/auth";
import Sidebar from "./_components/Sidebar";

// 첫 진입 때는 회원 정보를 기다린다. 메뉴 이동 때는 각 페이지의 Suspense가 본문 로딩을 맡는다.
export default function MyPageLayout({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8 sm:py-12">
      <Suspense fallback={<p role="status">내 정보를 불러오는 중…</p>}>
        <MemberArea>{children}</MemberArea>
      </Suspense>
    </main>
  );
}

// 공통 헤더 아래에서 회원 메뉴와 본문을 나란히 표시한다.
async function MemberArea({ children }: { children: ReactNode }) {
  await io();
  const account = await getCurrentAccount();
  if (!account) redirect("/login");

  return (
    <div className="grid items-start gap-7 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-10">
      <Sidebar nickname={account.member.nickname} email={account.email} />
      <section className="min-w-0">
        <Suspense fallback={<p role="status">불러오는 중…</p>}>{children}</Suspense>
      </section>
    </div>
  );
}
