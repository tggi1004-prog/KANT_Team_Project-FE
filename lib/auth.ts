// 회원 데이터 타입 가져오기
import type { Member } from "@/types/member";

// 회원 ID로 회원 정보를 조회하는 함수 가져오기
import { getMember } from "./members";

// 회원 ID를 전달받아 회원 정보 또는 null을 반환하는 비동기 함수
export async function getCurrentUser(memberId: string): Promise<Member | null> {
  // 전달받은 회원 ID로 DB에서 회원 정보 조회
  const member = await getMember(memberId);

  // 존재하지 않는 회원이면 null 반환
  if (!member) return null;

  // 탈퇴한 회원이면 null 반환
  if (member.deleted_at) return null;

  // 정상 회원이면 회원 정보 반환
  return member;
}
