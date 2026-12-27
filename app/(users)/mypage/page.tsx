import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { getOrderNumbers } from "@/lib/order-number";
import { io } from "next/cache";
import { ChevronRight, Package, Search } from "lucide-react";
import { requireMyPageAccount } from "@/app/(users)/mypage/requireMember";
import { pool } from "@/lib/db";
import type { OrderRow } from "@/types/db";
import { dateLabel, won } from "./shared";

type Order = Pick<OrderRow, "id" | "paid_at" | "status" | "total_amount"> & {
  product_name: string | null;
  image_url: string | null;
  count: number;
};

export default function MyPage({ searchParams }: PageProps<"/mypage">) {
  // 메뉴 이동 시에도 제목은 즉시 표시하고 주문 조회만 기다린다.
  return (
    <>
      <h1 className="font-title text-2xl">내 주문</h1>
      <Suspense fallback={<p className="mt-6" role="status">주문 내역을 불러오는 중…</p>}>
        <OrderList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

// 검색 조건을 읽는 시점도 Suspense 안에 두어 연도 변경 시 로딩 화면을 표시한다.
async function OrderList({ searchParams }: Pick<PageProps<"/mypage">, "searchParams">) {
  await io();
  const { member } = await requireMyPageAccount();

  // 연도 버튼과 주문 날짜의 기준을 한국 시간으로 맞춘다.
  const params = await searchParams;
  const current = Number(
    new Intl.DateTimeFormat("en", {
      timeZone: "Asia/Seoul",
      year: "numeric",
    }).format(new Date()),
  );
  // 올해부터 4년 전까지 허용하고, URL에 다른 연도가 들어오면 올해를 조회한다.
  const years = Array.from({ length: 5 }, (_, i) => current - i);
  const year = years.find((y) => String(y) === params.year) ?? current;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";

  // 주문 당시의 모든 상품명에서 검색하고 일치한 상품을 먼저 보여 준다.
  // LATERAL은 주문마다 상품을 조회한다. LIMIT 1로 대표 상품을 고르기 전에 COUNT로 전체 품목 수를 센다.
  const { rows } = await pool.query<Order>(
    `SELECT o.id, o.paid_at, o.status, o.total_amount,
            item.product_name, p.image_url, item.count
       FROM public.orders o
       LEFT JOIN LATERAL (
         SELECT i.product_name, i.product_id, count(*) OVER ()::int AS count,
                strpos(lower(i.product_name), lower($4)) > 0 AS matched
           FROM public.order_items i
          WHERE i.order_id = o.id
          ORDER BY matched DESC, i.id LIMIT 1
       ) item ON true
       LEFT JOIN public.products p ON p.id = item.product_id
      WHERE o.user_id = $1 AND o.paid_at >= $2 AND o.paid_at < $3
        AND ($4 = '' OR item.matched)
      ORDER BY o.paid_at DESC, o.id DESC`,
    [member.id, year + "-01-01T00:00:00+09:00", year + 1 + "-01-01T00:00:00+09:00", q],
  );
  const numbers = await getOrderNumbers(rows);

  return (
    <>
      {/* 검색어가 바뀌면 입력창을 다시 만들고 숨겨진 year 값으로 선택한 연도를 유지한다. */}
      <form key={q} action="/mypage" method="get" role="search" className="mt-6 flex gap-2">
        <input type="hidden" name="year" value={year} />
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-input px-3 focus-within:ring-2 focus-within:ring-ring">
          <Search size={18} aria-hidden className="text-muted-foreground" />
          <input
            name="q"
            type="search"
            aria-label="주문 상품명"
            defaultValue={q}
            maxLength={100}
            placeholder="주문한 상품명을 검색하세요"
            className="w-full min-w-0 py-3 text-sm outline-none"
          />
        </label>
        <button className="rounded-lg bg-foreground px-5 text-sm font-semibold text-background">
          검색
        </button>
      </form>
      <div className="my-5 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="주문 연도" className="flex flex-wrap gap-1.5">
          {years.map((value) => (
            <Link
              key={value}
              href={{ pathname: "/mypage", query: { year: value, ...(q && { q }) } }}
              aria-current={value === year ? "page" : undefined}
              className="rounded-full border border-border px-2 py-2 text-xs font-medium hover:bg-muted aria-[current=page]:bg-foreground aria-[current=page]:text-background sm:px-4"
            >
              {value}년
            </Link>
          ))}
        </nav>
        {q ? (
          <Link className="text-sm underline" href={"/mypage?year=" + year}>
            검색 초기화
          </Link>
        ) : (
          <p className="text-xs text-muted-foreground">
            모의 주문 내역이에요. 실제 결제는 없어요.
          </p>
        )}
      </div>
      <div className="overflow-hidden rounded-xl border border-border bg-card text-sm">
        <div className="hidden grid-cols-[7rem_1fr_6rem_7rem] bg-muted px-5 py-3 text-xs font-medium text-muted-foreground lg:grid">
          <span>주문일</span>
          <span>주문 상품</span>
          <span>상태</span>
          <span>결제 금액</span>
        </div>
        {rows.length === 0 && (
          <div className="py-16 text-center">
            <Package className="mx-auto mb-3 text-muted-foreground" aria-hidden />
            <p>{q ? "검색한 상품이 포함된 주문이 없어요." : year + "년 주문 내역이 없어요."}</p>
            <Link href="/products" className="mt-4 inline-block text-primary underline">
              상품 둘러보기
            </Link>
          </div>
        )}
        <ul className="divide-y divide-border">
          {rows.map((order) => (
            <li key={order.id}>
              <Link
                href={"/mypage/orders/" + order.id}
                className="grid grid-cols-2 items-center gap-y-3 px-4 py-5 hover:bg-muted/50 lg:grid-cols-[7rem_1fr_6rem_7rem] lg:px-5"
              >
                <span className="text-xs text-muted-foreground">{dateLabel(order.paid_at)}</span>
                <div className="col-span-2 row-start-2 flex min-w-0 items-center gap-3 pr-3 lg:col-span-1 lg:row-auto">
                  <div className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted">
                    {order.image_url ? (
                      <Image
                        src={order.image_url}
                        fill
                        sizes="64px"
                        alt=""
                        className="object-cover"
                      />
                    ) : (
                      <Package aria-hidden className="text-muted-foreground" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {order.product_name ?? "주문 상품"}
                      {order.count > 1 && " 외 " + (order.count - 1) + "개"}
                    </p>
                    <p className="mt-1 break-all text-xs text-muted-foreground">
                      주문번호 {numbers.get(order.id)?.number ?? "—"}
                    </p>
                  </div>
                </div>
                <span
                  className={
                    "w-fit justify-self-end rounded px-2 py-1 text-xs lg:justify-self-start " +
                    (order.status === "paid"
                      ? "bg-foreground text-background"
                      : "bg-muted text-muted-foreground")
                  }
                >
                  {order.status === "paid" ? "결제 완료" : "주문 취소"}
                </span>
                <strong className="col-span-2 flex items-center justify-between lg:col-span-1">
                  {won(order.total_amount)}
                  <ChevronRight size={16} aria-hidden />
                </strong>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
