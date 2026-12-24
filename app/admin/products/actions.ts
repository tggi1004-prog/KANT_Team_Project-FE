"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { readSaleStatus } from "@/lib/admin/product-input";
import { setSaleStatus } from "@/lib/admin/products";

// 서버 액션은 화면을 거치지 않고도 부를 수 있어서 함수마다 관리자인지 먼저 확인한다.

export type ActionResult = { ok: true } | { ok: false; message: string };

/** 홈, 목록, 상세, 패키지에 모두 나오는 정보라 전체 화면을 새로 읽게 한다. */
function refreshProducts() {
  revalidatePath("/", "layout");
}

function isProductId(id: unknown): id is number {
  return Number.isSafeInteger(id) && (id as number) > 0;
}

/** A-11 판매 상태 바꾸기 */
export async function setSaleStatusAction(id: number, status: string): Promise<ActionResult> {
  await requireAdmin();
  const nextStatus = readSaleStatus(status);
  if (!isProductId(id) || !nextStatus) return { ok: false, message: "입력값을 확인해 주세요." };
  try {
    if (!(await setSaleStatus(id, nextStatus))) {
      return { ok: false, message: "상품을 찾을 수 없어요. 새로고침해 주세요." };
    }
  } catch (error) {
    console.error("판매 상태 변경 실패:", error);
    return { ok: false, message: "상태를 바꾸지 못했어요. 다시 시도해 주세요." };
  }
  refreshProducts();
  return { ok: true };
}
