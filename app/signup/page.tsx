"use client";

import { useActionState } from "react";
import { createMember } from "./action";

// 회원가입 입력값을 createMember 서버 액션에 전달하는 테스트용 화면이다.
export default function SignupPage() {
  // message는 서버의 안내 문구, action은 폼 제출 함수, pending은 요청 진행 여부다.
  const [message, action, pending] = useActionState(createMember, "");

  return (
    <form action={action} className="flex flex-col gap-3 p-10">
      <h1>회원가입 테스트</h1>

      {/* 각 name은 회원가입 서버 액션이 FormData에서 읽는 키와 일치해야 한다. */}
      <input name="nickname" placeholder="닉네임" />
      <input name="email" placeholder="이메일" />
      <input name="pwd" type="password" placeholder="비밀번호" />
      <input name="pwdConfirm" type="password" placeholder="비밀번호 확인" />

      {/* 가입 처리 중 같은 요청을 중복 제출하지 않도록 버튼을 잠근다. */}
      <button disabled={pending}>회원가입</button>

      {/* 입력 오류나 이메일 인증 안내를 서버에서 받은 문구로 표시한다. */}
      <p className="text-red-500">{message}</p>
    </form>
  );
}
