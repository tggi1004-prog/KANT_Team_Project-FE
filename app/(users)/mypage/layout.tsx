import Link from "next/link";
import { Suspense, type ReactNode } from "react";

// 내 정보와 주문 내역에서 동일한 탐색 메뉴를 유지하고 본문만 교체한다.
export default function MyPageLayout({ children }: { children: ReactNode }) {
  return (
    <main lang="ko" className="min-h-screen bg-stone-50 px-5 py-10 text-stone-900 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <header className="mb-7 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-teal-900">
            <svg aria-hidden="true" width="30" height="30" viewBox="0 0 32 32" fill="none"
              stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round">
              <path d="M3 14 16 3l13 11M6 12v16h20V12" />
              <path fill="#ffc65c" d="M12 28V15h8v13z" />
            </svg>
            자취 바구니
          </Link>
          {/* 마이페이지 안에서 회원 정보와 주문 목록 사이를 이동한다. */}
          <nav aria-label="마이페이지" className="flex gap-4 text-sm font-semibold">
            <Link href="/mypage" className="hover:underline">내 정보</Link>
            <Link href="/mypage/orders" className="hover:underline">주문 내역</Link>
          </nav>
        </header>
        <section className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-10">
          {/* 세션과 DB를 조회하는 동안에도 공통 메뉴는 먼저 표시한다. */}
          <Suspense fallback={<p role="status">내 정보를 불러오는 중…</p>}>
            {children}
          </Suspense>
        </section>
      </div>
    </main>
  );
}
