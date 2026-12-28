// 인증 관련 코드가 클라이언트에서 사용되지 않도록 서버 전용으로 지정
import "server-only";

import { io } from "next/cache";
import { notFound } from "next/navigation";
import { cache } from "react";

// 회원 정보 데이터 타입
import type { Member } from "@/types/member";

// 회원 ID를 기준으로 DB에서 회원 프로필을 조회하는 함수
import { getMember } from "./members";

// Supabase 인증 기능을 사용하기 위한 서버 클라이언트 생성 함수
import { createSupabaseClient } from "@/lib/supabase";

// 현재 로그인한 회원 정보를 조회하는 공통 함수
// 장바구니, 주문, 헤더 등 로그인 상태 확인이 필요한 곳에서 사용
export async function getCurrentUser(): Promise<Member | null> {
  // 현재 로그인한 계정의 회원 정보와 이메일 조회
  const account = await getCurrentAccount();

  // 계정 정보가 존재하면 회원 프로필만 반환하고 없으면 null 반환
  return account?.member ?? null;
}

// 마이페이지에서 회원 프로필과 인증 이메일을 함께 조회하기 위한 함수
// cache()는 같은 서버 렌더링 요청 안에서만 결과를 공유하고, 다음 요청에서는 다시 조회함
export const getCurrentAccount = cache(async () => {
  // Supabase가 세션 만료를 확인할 때 Date.now()를 쓰므로 사전 렌더링에서는 여기서 멈추고 실제 요청 때 실행한다.
  // 이 함수를 쓰는 화면은 Suspense로 감싸야 한다.
  await io();

  // 현재 요청의 쿠키를 사용하는 Supabase 서버 클라이언트 생성
  const supabase = await createSupabaseClient();

  // 로그인 세션을 기반으로 Supabase Auth에서 사용자 인증 정보 조회
  const { data, error } = await supabase.auth.getUser();

  // 인증에 실패하거나 로그인한 사용자가 없으면 null 반환
  if (error || !data.user) return null;

  // Supabase Auth에서 확인한 회원 ID(UUID)를 이용하여 DB 프로필 조회
  // 탈퇴 후에도 인증 계정이 남을 수 있어 프로필 상태까지 확인
  const member = await getMember(data.user.id);

  // 회원 프로필이 존재하지 않거나 탈퇴한 회원이면 null 반환
  if (!member || member.deleted_at) return null;

  // DB에서 조회한 회원 프로필과 Supabase Auth의 이메일을 객체로 반환
  return { member, email: data.user.email };
});

// 관리자 전용 - 비로그인 또는 일반 회원 접근 시 404 응답
// /admin 화면은 proxy.ts가 차단 / action은 다른 경로로도 호출할 수 있어 직접 확인
export async function requireAdmin(): Promise<Member> {
  const member = await getCurrentUser();
  if (member?.role !== "admin") notFound();
  return member;
}
