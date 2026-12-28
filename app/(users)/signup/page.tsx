"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { createMember } from "./action";

const inputStyle =
  "w-full min-w-0 rounded-lg border border-input bg-background px-4 py-3 text-base font-normal text-foreground placeholder:text-muted-foreground/80 focus:border-primary focus:ring-2 focus:ring-primary/20";

export default function SignupPage() {
  // 기존 서버 액션의 검증 결과를 보여 주고 제출 중 중복 요청을 막는다.
  const [message, action, pending] = useActionState(createMember, "");
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [pwdconfirm, setPwdConfirm] = useState("");

  return (
    <main className="flex flex-1 items-start justify-center bg-background px-4 py-10 text-foreground sm:py-14">
      <form
        action={action}
        noValidate
        className="grid w-full max-w-xl gap-5 rounded-2xl border border-border bg-card p-6 sm:p-10"
      >
        <header className="text-center">
          <h1 className="font-title text-3xl font-bold">회원가입</h1>
        </header>

        {/* 프로필 테이블에 저장되는 닉네임을 입력받는다. */}
        <label className="grid min-w-0 gap-2 text-sm font-semibold">
          닉네임
          <input
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            className={inputStyle}
            type="text"
            name="nickname"
            placeholder="닉네임 입력 (최대 20자)"
            autoComplete="nickname"
            required
          />
        </label>

        <label className="grid min-w-0 gap-2 text-sm font-semibold">
          이메일
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputStyle}
            type="email"
            name="email"
            placeholder="example@email.com"
            autoComplete="email"
            required
          />
        </label>

        {/* 좁은 화면에서는 두 비밀번호 입력란을 세로로 배치한다. */}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid min-w-0 gap-2 text-sm font-semibold">
            비밀번호
            <input
              value={pwd}
              onChange={(e) => setPwd(e.target.value)}
              className={inputStyle}
              type="password"
              name="pwd"
              placeholder="8자 이상"
              autoComplete="new-password"
              required
            />
          </label>
          <label className="grid min-w-0 gap-2 text-sm font-semibold">
            비밀번호 확인
            <input
              value={pwdconfirm}
              onChange={(e) => setPwdConfirm(e.target.value)}
              className={inputStyle}
              type="password"
              name="pwdConfirm"
              placeholder="한 번 더 입력"
              autoComplete="new-password"
              required
            />
          </label>
        </div>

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
          {pending ? "회원가입 처리 중…" : "가입 완료 · 로그인으로"}
        </button>
        <Link
          href="/login"
          className="justify-self-center text-sm font-semibold text-primary hover:underline"
        >
          로그인
        </Link>
      </form>
    </main>
  );
}
