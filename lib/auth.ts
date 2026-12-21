import "server-only";

import type { Member } from "@/types/member";
import { getMember } from "./members";
import { createSupabaseClient } from "@/lib/supabase";

// 현재 로그인한 회원 정보 조회
export async function getCurrentUser(): Promise<Member | null> {
  // Supabase 클라이언트 생성
  const supabase = await createSupabaseClient();

  // 현재 로그인한 회원의 인증 정보 조회
  const { data, error } = await supabase.auth.getUser();

  // 로그인하지 않았거나 인증에 실패한 경우
  if (error || !data.user) return null;

  // 로그인한 회원의 고유 ID 가져오기
  const memberId = data.user.id;

  // 회원 ID를 이용하여 DB에서 프로필 조회
  const member = await getMember(memberId);

  // 존재하지 않는 회원이면 null 반환
  if (!member) return null;

  // 탈퇴한 회원이면 null 반환
  if (member.deleted_at) return null;

  // 정상 회원이면 회원 정보 반환
  return member;
}
