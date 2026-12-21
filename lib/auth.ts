import "server-only";

import type { Member } from "@/types/member";
import { getMember } from "./members";
import { createSupabaseClient } from "@/lib/supabase";

export async function getCurrentUser(): Promise<Member | null> {
  const account = await getCurrentAccount();
  return account?.member ?? null;
}

// 내 정보 화면에서만 인증 이메일을 함께 사용한다.
export async function getCurrentAccount() {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  // 탈퇴 후에도 인증 계정이 남을 수 있어 프로필 상태까지 확인한다.
  const member = await getMember(data.user.id);
  if (!member || member.deleted_at) return null;

  return { member, email: data.user.email };
}
