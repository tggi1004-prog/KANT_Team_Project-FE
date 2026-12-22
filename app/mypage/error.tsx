"use client";

import Link from "next/link";

export default function MyPageError({ reset }: { reset: () => void }) {
  return (
    <div role="alert" className="py-8 text-center">
      <h1 className="mb-5 text-xl font-bold">정보를 불러오지 못했어요.</h1>
      <button className="mr-6 underline" onClick={reset}>다시 시도</button>
      <Link className="underline" href="/">홈으로</Link>
    </div>
  );
}
