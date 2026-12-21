"use client";

import Image from "next/image";
import Link from "next/link";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="grid flex-1 place-items-center bg-background px-6 py-16 text-center text-foreground">
      <div className="flex w-full max-w-120 flex-col items-center gap-5">
        <Image
          src="/images/illustrations/error.webp"
          alt=""
          width={1254}
          height={1254}
          sizes="240px"
          loading="eager"
          className="h-auto w-60 max-w-full"
        />

        <h1 className="font-title text-3xl font-bold">문제가 생겼어요</h1>
        <p>잠시 후 다시 시도해 주세요.</p>

        <div className="flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
          <button
            type="button"
            onClick={reset}
            className="cursor-pointer rounded-md bg-secondary px-5 py-3 font-semibold text-secondary-foreground hover:bg-secondary/90"
          >
            다시 시도하기
          </button>
          <Link
            href="/"
            className="rounded-md border border-secondary px-5 py-3 font-semibold text-secondary hover:bg-secondary/10"
          >
            홈으로 돌아가기
          </Link>
        </div>
      </div>
    </main>
  );
}
