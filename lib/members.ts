import "server-only";
import type { OrderRow, OrderItemRow } from "@/types/db";
import type { Member } from "@/types/member";
import { pool } from "./db";

export async function getMember(id: string): Promise<Member | undefined> {
  const result = await pool.query<Member>(
    "SELECT id, nickname, role, deleted_at, created_at FROM public.profiles WHERE id = $1",
    [id],
  );
  return result.rows[0];
}

// 회원 ID는 서버에서 인증한 값만 사용한다.
export async function updateNickname(userId: string, nickname: string) {
  const result = await pool.query(
    "UPDATE public.profiles SET nickname = $2 WHERE id = $1 AND deleted_at IS NULL",
    [userId, nickname],
  );
  return result.rowCount === 1;
}

// 탈퇴와 장바구니 정리는 팀 DB에 정의된 함수에서 함께 처리한다.
export async function withdrawMember(userId: string) {
  await pool.query("SELECT public.soft_delete_account($1)", [userId]);
}

// 마이페이지에서는 로그인한 회원의 주문만 조회한다.
type Summary = Pick<OrderRow, "id" | "status" | "total_amount" | "paid_at">;
type Item = Pick<OrderItemRow, "product_name" | "unit_price" | "quantity">;

export async function getMemberOrders(userId: string) {
  const result = await pool.query<
    Summary & { first_name: string | null; count: number }
  >(
    `SELECT o.id, o.status, o.total_amount, o.paid_at,
            (array_agg(i.product_name ORDER BY i.id))[1] AS first_name,
            count(i.id)::int AS count
       FROM public.orders o LEFT JOIN public.order_items i ON i.order_id = o.id
      WHERE o.user_id = $1
      GROUP BY o.id ORDER BY o.paid_at DESC, o.id DESC`,
    [userId],
  );
  return result.rows;
}

export async function getMemberOrder(userId: string, orderId: string) {
  // 주문 당시 상품명과 단가를 사용해 상품 변경 후에도 내역을 유지한다.
  const result = await pool.query<
    Summary &
      Pick<OrderRow, "recipient_name" | "phone" | "address"> & { items: Item[] }
  >(
    `SELECT o.id, o.status, o.total_amount, o.paid_at,
            o.recipient_name, o.phone, o.address,
            COALESCE(json_agg(json_build_object(
              'product_name', i.product_name, 'unit_price', i.unit_price,
              'quantity', i.quantity
            ) ORDER BY i.id) FILTER (WHERE i.id IS NOT NULL), '[]') AS items
       FROM public.orders o LEFT JOIN public.order_items i ON i.order_id = o.id
      WHERE o.user_id = $1 AND o.id = $2 GROUP BY o.id`,
    [userId, orderId],
  );
  return result.rows[0] ?? null;
}

// DB 함수가 소유자와 결제 상태를 재확인하고 재고를 복구한다.
export async function cancelMemberOrder(userId: string, orderId: string) {
  await pool.query("SELECT public.cancel_order($1, $2)", [userId, orderId]);
}
