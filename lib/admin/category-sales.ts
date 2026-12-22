import "server-only";
import { pool } from "@/lib/db";
import type { DashboardRange } from "@/lib/admin/range";
import type { ProductCategory } from "@/types/db";

export type CategorySlice = {
  /** 상품 대분류. 상위 4개 밖은 "other", 상품이 지워진 주문 줄은 "unknown" */
  category: ProductCategory | "other" | "unknown";
  quantity: number;
};

/** 결제 완료(paid) 주문만 센다(취소 제외). 요약 카드 매출·TOP 5와 같은 조건을 맞추기 위함 */
export async function getCategorySales(range: DashboardRange): Promise<CategorySlice[]> {
  const { rows } = await pool.query<CategorySlice>(
    `with sales as (
       select coalesce(p.category, 'unknown') as category,
              sum(oi.quantity) as quantity
         from public.order_items oi
         join public.orders o on o.id = oi.order_id
         left join public.products p on p.id = oi.product_id
        where o.status = 'paid'
          and o.created_at >= ($1::date)::timestamp at time zone 'Asia/Seoul'
          and o.created_at <  ($2::date + 1)::timestamp at time zone 'Asia/Seoul'
        group by 1
     ),
     labeled as (
       select case
                when count(*) over () > 5
                 and row_number() over (order by quantity desc, category) > 4 then 'other'
                else category
              end as label,
              quantity
         from sales
     )
     select label as "category", sum(quantity) as "quantity"
       from labeled
      group by label
      order by label = 'other', sum(quantity) desc, label`,
    [range.from, range.to],
  );
  return rows;
}
