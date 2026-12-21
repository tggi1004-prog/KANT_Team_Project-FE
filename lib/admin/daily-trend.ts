import "server-only";
import { pool } from "@/lib/db";
import type { DashboardRange } from "@/lib/admin/range";

export type DailyTrendPoint = {
  date: string; // YYYY-MM-DD
  orderCount: number;
  revenue: number;
};

/**
 * 일별 주문 수(취소 포함)·매출(결제 완료만, 저장된 total_amount).
 * 날짜는 KST로 자르고, 주문이 없는 날도 generate_series로 0을 채워 선택 기간 일수만큼 반환함.
 */
export async function getDailyTrend(
  range: DashboardRange,
): Promise<DailyTrendPoint[]> {
  const { rows } = await pool.query<DailyTrendPoint>(
    `with days as (
       select d::date as day
         from generate_series($1::date, $2::date, interval '1 day') as d
     ),
     daily as (
       select (o.created_at at time zone 'Asia/Seoul')::date as day,
              count(*) as order_count,
              sum(o.total_amount) filter (where o.status = 'paid') as revenue
         from public.orders o
        where o.created_at >= ($1::date)::timestamp at time zone 'Asia/Seoul'
          and o.created_at <  ($2::date + 1)::timestamp at time zone 'Asia/Seoul'
        group by 1
     )
     select to_char(days.day, 'YYYY-MM-DD') as "date",
            coalesce(daily.order_count, 0) as "orderCount",
            coalesce(daily.revenue, 0)     as "revenue"
       from days
       left join daily on daily.day = days.day
      order by days.day`,
    [range.from, range.to],
  );
  return rows;
}
