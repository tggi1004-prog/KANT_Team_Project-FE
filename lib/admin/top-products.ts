import "server-only";
import { pool } from "@/lib/db";
import type { DashboardRange } from "@/lib/admin/range";

export type TopProduct = { rank: number; name: string; quantity: number };

/**
 * 결제 완료(paid) 주문만 센다(취소 제외).
 * 상품이 지워져도 순위에서 빠지지 않도록 주문 당시 이름으로 묶고, 이름이 바뀐 상품은 가장 최근 주문 당시 이름을 쓴다.
 */
export async function getTopProducts(range: DashboardRange): Promise<TopProduct[]> {
  const { rows } = await pool.query<TopProduct>(
    `select row_number() over (order by sum(oi.quantity) desc, min(oi.product_name)) as "rank",
            (array_agg(oi.product_name order by o.created_at desc))[1] as "name",
            sum(oi.quantity) as "quantity"
       from public.order_items oi
       join public.orders o on o.id = oi.order_id
      where o.status = 'paid'
        and o.created_at >= ($1::date)::timestamp at time zone 'Asia/Seoul'
        and o.created_at <  ($2::date + 1)::timestamp at time zone 'Asia/Seoul'
      group by coalesce(oi.product_id::text, 'name:' || oi.product_name)
      order by 1
      limit 5`,
    [range.from, range.to],
  );
  return rows;
}
