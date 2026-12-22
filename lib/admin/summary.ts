import "server-only";
import { cache } from "react";
import { pool } from "@/lib/db";
import { getPreviousPeriod, type DashboardRange } from "@/lib/admin/range";

// 요약 카드 4개용 조회. 전체 회원 수·상품은 기간과 무관한 현재 값,
// 신규 가입·주문 수·매출은 선택 기간 값.
// 한 카드의 값과 보조 문구가 같은 조회를 쓰는 경우가 있어 React cache로 요청 안에서 한 번만 실행함.

/** 전체 회원 수(탈퇴 제외). 기간과 무관함 */
export const getMemberTotal = cache(async (): Promise<number> => {
  const { rows } = await pool.query<{ total: number }>(
    `select count(*) as "total"
       from public.profiles
      where deleted_at is null`,
  );
  return rows[0].total;
});

const countNewMembers = cache(async (from: string, to: string): Promise<number> => {
  const { rows } = await pool.query<{ joined: number }>(
    `select count(*) as "joined"
       from public.profiles
      where deleted_at is null
        and created_at >= ($1::date)::timestamp at time zone 'Asia/Seoul'
        and created_at <  ($2::date + 1)::timestamp at time zone 'Asia/Seoul'`,
    [from, to],
  );
  return rows[0].joined;
});

/**
 * 선택 기간(KST)에 가입한 회원 수.
 * 전체 회원 수와 같은 deleted_at is null 기준이라 전체보다 많을 수 없음.
 */
export function getNewMemberCount(range: DashboardRange): Promise<number> {
  return countNewMembers(range.from, range.to);
}

export type ProductSummary = { total: number; onSale: number; soldOut: number; hidden: number };

/** 상품 수. 판매중 = on_sale이고 재고 있음, 품절 = on_sale이고 stock 0, 숨김 = hidden(재고 무관). 기간과 무관함 */
export const getProductSummary = cache(async (): Promise<ProductSummary> => {
  const { rows } = await pool.query<ProductSummary>(
    `select count(*) as "total",
            count(*) filter (where sale_status = 'on_sale' and stock > 0) as "onSale",
            count(*) filter (where sale_status = 'on_sale' and stock = 0) as "soldOut",
            count(*) filter (where sale_status = 'hidden') as "hidden"
       from public.products`,
  );
  return rows[0];
});

export type OrderCountSummary = { current: number; previous: number };

// $1 = 직전 기간 시작일, $2 = 선택 기간 시작일, $3 = 선택 기간 종료일(포함)
const countOrders = cache(
  async (previousFrom: string, from: string, to: string): Promise<OrderCountSummary> => {
    const { rows } = await pool.query<OrderCountSummary>(
      `select count(*) filter (where o.created_at >= ($2::date)::timestamp at time zone 'Asia/Seoul') as "current",
              count(*) filter (where o.created_at <  ($2::date)::timestamp at time zone 'Asia/Seoul') as "previous"
         from public.orders o
        where o.created_at >= ($1::date)::timestamp at time zone 'Asia/Seoul'
          and o.created_at <  ($3::date + 1)::timestamp at time zone 'Asia/Seoul'`,
      [previousFrom, from, to],
    );
    return rows[0];
  },
);

/**
 * 선택 기간과 바로 앞 같은 길이 기간(KST)에 들어온 주문 건수.
 * 취소된 주문도 "들어온 주문"으로 셈.
 */
export function getOrderCountSummary(range: DashboardRange): Promise<OrderCountSummary> {
  return countOrders(getPreviousPeriod(range).from, range.from, range.to);
}

/** 선택 기간 매출 합계(결제 완료만, 취소 제외) */
export async function getRevenueTotal(range: DashboardRange): Promise<number> {
  const { rows } = await pool.query<{ revenue: number }>(
    `select coalesce(sum(o.total_amount), 0) as "revenue"
       from public.orders o
      where o.status = 'paid'
        and o.created_at >= ($1::date)::timestamp at time zone 'Asia/Seoul'
        and o.created_at <  ($2::date + 1)::timestamp at time zone 'Asia/Seoul'`,
    [range.from, range.to],
  );
  return rows[0].revenue;
}
