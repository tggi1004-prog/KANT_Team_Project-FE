"use client";

import Link from "next/link";
import { Suspense, useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { ShoppingCart } from "lucide-react";
import { login } from "./action";

const inputStyle =
  "w-full min-w-0 rounded-lg border border-input bg-background px-4 py-3 text-base font-normal text-foreground placeholder:text-muted-foreground/80 focus:border-primary focus:ring-2 focus:ring-primary/20";

export default function LoginPage() {
  // 기존 서버 액션의 검증 결과를 보여 주고 제출 중 중복 요청을 막는다.

  return (
    <Suspense fallback={<p>로그인 화면을 불러오는 중입니다.</p>}>
      <LoginForm />
    </Suspense>
  );
}
function LoginForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/";
  const [message, action, pending] = useActionState(login, "");

  return (
    <main className="flex flex-1 items-start justify-center bg-background px-4 py-10 text-foreground sm:py-14">
      <form
        action={action}
        className="grid w-full max-w-md gap-5 rounded-2xl border border-border bg-card p-6 sm:p-10"
      >
        <input type="hidden" name="next" value={next} />

        <header className="text-center">
          <h1 className="font-title text-3xl font-bold">로그인</h1>
        </header>

        {/* 어느 화면에서 로그인하러 와도 같은 안내를 보여 주고 아이콘과 문구를 함께 가운데 정렬한다. */}
        <p className="flex items-center gap-2 rounded-lg bg-muted px-4 py-3 text-sm justify-center">
          <ShoppingCart size={18} aria-hidden="true" />
          방한칸에서 필요한 물품을 편하게 구매하세요~
        </p>

        <label className="grid min-w-0 gap-2 text-sm font-semibold">
          이메일
          <input
            className={inputStyle}
            type="email"
            name="email"
            placeholder="example@email.com"
            autoComplete="email"
            required
          />
        </label>

        <label className="grid min-w-0 gap-2 text-sm font-semibold">
          비밀번호
          <input
            className={inputStyle}
            type="password"
            name="pwd"
            placeholder="비밀번호 입력"
            autoComplete="current-password"
            required
          />
        </label>

        {message && (
          <p role="status" className="text-sm font-medium text-destructive">
            {message}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="cursor-pointer rounded-lg bg-secondary px-5 py-3 font-semibold text-secondary-foreground hover:bg-secondary/90 disabled:opacity-60"
        >
          {pending ? "로그인 처리 중…" : "로그인"}
        </button>
        <Link
          href="/signup"
          className="justify-self-center text-sm font-semibold text-primary hover:underline"
        >
          회원가입
        </Link>
      </form>
    </main>
  );
}
