import "server-only";
import { pool } from "@/lib/db";

type NumberedOrder = {
  id: string;
  number: string;
  monthly_total: number;
};

// 권한을 확인한 주문만 전달받는다. 조회와 취소에는 계속 원래 UUID를 사용한다.
export async function getOrderNumbers(orders: readonly { id: string }[]) {
  const numbers = new Map<string, NumberedOrder>();
  if (!orders.length) return numbers;

  // 한국 시간 기준으로 해당 월의 전체 주문에 먼저 순번을 매긴 뒤 요청한 주문만 반환한다.
  // 취소 주문도 포함하고, 주문 시각이 같은 경우에는 UUID로 순서를 고정한다.
  const { rows } = await pool.query<NumberedOrder>(
    `WITH months AS (
       SELECT DISTINCT date_trunc('month', paid_at AT TIME ZONE 'Asia/Seoul') AS start_at
       FROM public.orders WHERE id = ANY($1::uuid[])
     ), ranked AS (
       SELECT o.id, m.start_at,
              row_number() OVER (PARTITION BY m.start_at ORDER BY o.paid_at, o.id) AS seq,
              count(*) OVER (PARTITION BY m.start_at)::int AS monthly_total
       FROM months m JOIN public.orders o
         ON o.paid_at >= (m.start_at AT TIME ZONE 'Asia/Seoul')
        AND o.paid_at < ((m.start_at + interval '1 month') AT TIME ZONE 'Asia/Seoul')
     )
     SELECT id, monthly_total,
            to_char(start_at, 'YYYY-MM-') ||
            lpad(seq::text, greatest(5, length(seq::text)), '0') AS number
     FROM ranked WHERE id = ANY($1::uuid[])`,
    [orders.map((order) => order.id)],
  );
  // 예: 2026-12-00001. 10만 건부터는 순번을 자르지 않고 자릿수를 늘린다.
  for (const row of rows) numbers.set(row.id, row);
  return numbers;
}
