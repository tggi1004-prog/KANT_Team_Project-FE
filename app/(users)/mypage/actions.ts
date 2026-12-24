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

// 닉네임 폼의 이전 상태와 입력값을 받아 화면에 표시할 결과 메시지를 반환한다.
export async function saveNickname(_prev: string, form: FormData) {
  const member = await requireMember();
  const value = form.get("nickname");
  // 파일이나 누락된 값은 빈 문자열로 취급하고 앞뒤 공백은 길이에서 제외한다.
  const nickname = typeof value === "string" ? value.trim() : "";
  if (!nickname || Array.from(nickname).length > 20) {
    return "닉네임은 1~20자로 입력해 주세요.";
  }
  try {
    // 폼에 포함된 ID를 신뢰하지 않고 현재 세션의 회원만 수정한다.
    if (!(await updateNickname(member.id, nickname))) return "회원 정보를 확인해 주세요.";
  } catch {
    return "저장하지 못했습니다. 잠시 후 다시 시도해 주세요.";
  }
  // 저장된 닉네임이 다시 조회되도록 내 정보 화면을 갱신한다.
  revalidatePath("/mypage");
  return "닉네임을 저장했습니다.";
}

// 탈퇴 확인을 거친 요청만 처리하고, 주문 기록은 DB의 소프트 삭제 정책에 따라 유지한다.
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
  // 탈퇴 처리는 끝났으므로 로그아웃 실패와 탈퇴 실패를 구분해 안내한다.
  if (error) return "탈퇴는 완료됐지만 로그아웃에 실패했습니다. 다시 로그아웃해 주세요.";
  redirect("/login");
}

// 주문 번호는 폼에서 받지만 주문 소유자와 취소 가능 상태는 DB 함수에서 검사한다.
export async function cancelOrder(_prev: string, form: FormData) {
  const member = await requireMember();
  const id = form.get("confirmed");
  if (typeof id !== "string" || !isOrderId(id)) return "주문 번호를 확인해 주세요.";
  try {
    await cancelMemberOrder(member.id, id);
  } catch {
    return "취소하지 못했습니다. 주문 상태를 다시 확인해 주세요.";
  }
  // 목록과 상세 화면 모두 같은 취소 상태가 보이도록 두 경로를 갱신한다.
  revalidatePath("/mypage/orders");
  revalidatePath("/mypage/orders/" + id);
  return "주문이 취소됐습니다.";
}
