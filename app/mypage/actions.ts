"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { updateNickname, withdrawMember, cancelMemberOrder } from "@/lib/members";
import { createSupabaseClient } from "@/lib/supabase";
import { isOrderId } from "./shared";

// 화면을 열어 둔 사이 세션이 만료될 수 있어 요청마다 다시 확인한다.
async function requireMember() {
  const member = await getCurrentUser();
  if (!member) redirect("/login");
  return member;
}

export async function saveNickname(_prev: string, form: FormData) {
  const member = await requireMember();
  const value = form.get("nickname");
  const nickname = typeof value === "string" ? value.trim() : "";
  if (!nickname || Array.from(nickname).length > 20) {
    return "닉네임은 1~20자로 입력해 주세요.";
  }
  try {
    if (!(await updateNickname(member.id, nickname))) return "회원 정보를 확인해 주세요.";
  } catch {
    return "저장하지 못했습니다. 잠시 후 다시 시도해 주세요.";
  }
  revalidatePath("/mypage");
  return "닉네임을 저장했습니다.";
}

export async function withdraw(_prev: string, form: FormData) {
  const member = await requireMember();
  if (form.get("confirmed") !== "withdraw") return "탈퇴 여부를 확인해 주세요.";
  const supabase = await createSupabaseClient();
  try {
    await withdrawMember(member.id);
  } catch {
    return "탈퇴하지 못했습니다. 잠시 후 다시 시도해 주세요.";
  }
  // 탈퇴가 반영된 뒤 현재 브라우저의 로그인 세션을 정리한다.
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) return "탈퇴는 완료됐지만 로그아웃에 실패했습니다. 다시 로그아웃해 주세요.";
  redirect("/login");
}

export async function cancelOrder(_prev: string, form: FormData) {
  const member = await requireMember();
  const id = form.get("confirmed");
  if (typeof id !== "string" || !isOrderId(id)) return "주문 번호를 확인해 주세요.";
  try {
    await cancelMemberOrder(member.id, id);
  } catch {
    return "취소하지 못했습니다. 주문 상태를 다시 확인해 주세요.";
  }
  revalidatePath("/mypage/orders");
  revalidatePath("/mypage/orders/" + id);
  return "주문이 취소됐습니다.";
}
