"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { cancelMemberOrder } from "@/lib/members";
import { isOrderId } from "./shared";

// 주문 소유자와 취소 가능 상태는 DB 함수에서도 확인한다.
export async function cancelOrder(_prev: string, form: FormData) {
  const member = await getCurrentUser();
  if (!member) redirect("/login");
  const id = form.get("confirmed");
  if (typeof id !== "string" || !isOrderId(id)) return "주문 번호를 확인해 주세요.";
  try {
    await cancelMemberOrder(member.id, id);
  } catch {
    return "취소하지 못했습니다. 잠시 후 다시 시도해 주세요.";
  }
  // 취소 후 목록과 상세에서 결제 상태가 다르게 보이지 않도록 두 화면을 갱신한다.
  revalidatePath("/mypage");
  revalidatePath("/mypage/orders");
  revalidatePath("/mypage/orders/" + id);
  return "주문이 취소됐습니다.";
}
