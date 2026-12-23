"use client";

import Link from "next/link";

// 마이페이지 하위 화면에서 처리하지 못한 오류가 발생했을 때 표시한다.
export default function MyPageError({ reset }: { reset: () => void }) {
  return (
    <div role="alert" className="py-8 text-center">
      <h1 className="mb-5 text-xl font-bold">정보를 불러오지 못했어요.</h1>
      {/* reset을 호출해 오류가 발생한 화면의 렌더링을 다시 시도한다. */}
      <button className="mr-6 underline" onClick={reset}>다시 시도</button>
      <Link className="underline" href="/">홈으로</Link>
    </div>
  );
}
