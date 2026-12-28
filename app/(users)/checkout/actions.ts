"use server";

import { getCurrentUser } from "@/lib/auth";
import { createOrder } from "@/lib/orders";

export async function placeOrder(
  recipientName: string,
  phone: string,
  address: string,
  items: { product_id: number; quantity: number }[],
  requestId: string,
  expectedTotal: number,
) {
  const member = await getCurrentUser();
  if (!member) return { error: "로그인이 필요해요" };

  try {
    const orderId = await createOrder(
      member.id,
      JSON.stringify(items),
      recipientName,
      phone,
      address,
      requestId,
      expectedTotal,
    );
    return { orderId };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "주문하지 못했어요",
    };
  }
}
