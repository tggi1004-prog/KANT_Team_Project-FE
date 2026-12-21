import "server-only";
import { pool } from "@/lib/db";
import type { DashboardRange } from "@/lib/admin/range";
import type { OrderStatus } from "@/types/db";

export type RecentOrder = {
  id: string;
  status: OrderStatus;
  totalAmount: number;
  orderedAt: string; // MM.DD HH:MM (KST)
  nickname: string;
  firstItemName: string | null;
  itemCount: number;
};

/** 취소 주문도 들어온 주문이라 함께 보여준다(요약 카드 주문 수와 같은 기준) */
export async function getRecentOrders(range: DashboardRange): Promise<RecentOrder[]> {
  const { rows } = await pool.query<RecentOrder>(
    `select o.id,
            o.status,
            o.total_amount as "totalAmount",
            to_char(o.created_at at time zone 'Asia/Seoul', 'MM.DD HH24:MI') as "orderedAt",
            pr.nickname,
            items.first_name as "firstItemName",
            items.item_count as "itemCount"
       from public.orders o
       join public.profiles pr on pr.id = o.user_id
      cross join lateral (
        select (array_agg(oi.product_name order by oi.id))[1] as first_name,
               count(*) as item_count
          from public.order_items oi
         where oi.order_id = o.id
      ) items
      where o.created_at >= ($1::date)::timestamp at time zone 'Asia/Seoul'
        and o.created_at <  ($2::date + 1)::timestamp at time zone 'Asia/Seoul'
      order by o.created_at desc
      limit 5`,
    [range.from, range.to],
  );
  return rows;
}
