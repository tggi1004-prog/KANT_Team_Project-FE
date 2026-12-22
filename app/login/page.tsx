"use client";

import { useActionState } from "react";
import { login } from "./action";

// 이메일과 비밀번호로 로그인 서버 액션을 검증하는 테스트용 화면이다.
export default function LoginPage() {
  // 로그인 실패 시 반환된 메시지를 표시하고 처리 중에는 재제출을 막는다.
  const [message, action, pending] = useActionState(login, "");

  return (
    <form action={action} className="flex flex-col gap-3 p-10">
      <h1>로그인 테스트</h1>

      {/* 서버 액션이 email과 pwd라는 키로 읽을 수 있도록 입력 이름을 맞춘다. */}
      <input name="email" placeholder="이메일" />
      <input name="pwd" type="password" placeholder="비밀번호" />

      <button disabled={pending}>로그인</button>

      {/* 로그인 성공 시 서버에서 이동하므로 이 위치에는 실패 안내가 표시된다. */}
      <p className="text-red-500">{message}</p>
    </form>
  );
}
