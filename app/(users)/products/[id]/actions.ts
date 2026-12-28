"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { setProductLike } from "@/lib/members";

// 회원 ID는 클라이언트에서 받지 않고 현재 세션으로 확인한다.
export async function saveProductLike(productId: number, liked: boolean) {
  const member = await getCurrentUser();
  if (!member) redirect("/login");
  if (!Number.isSafeInteger(productId) || productId < 1 || typeof liked !== "boolean") {
    return "상품 정보를 확인해 주세요.";
  }
  try {
    await setProductLike(member.id, productId, liked);
  } catch {
    return "찜을 저장하지 못했어요. 다시 시도해 주세요.";
  }
  revalidatePath(`/products/${productId}`);
  revalidatePath("/products");
  return "";
}
