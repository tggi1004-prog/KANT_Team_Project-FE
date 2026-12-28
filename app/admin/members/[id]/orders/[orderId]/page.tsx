import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getMemberOrder } from "@/lib/members";
import { formatMemberDate } from "@/lib/admin/members";
import { formatPrice } from "@/lib/format";
import { getOrderNumbers } from "@/lib/order-number";

type Props = PageProps<"/admin/members/[id]/orders/[orderId]">;

export default function MemberOrderPage({ params, searchParams }: Props) {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-5 p-4 md:p-7">
      <h1 className="font-title text-2xl">주문 상세</h1>
      <Suspense fallback={<p role="status">주문서를 불러오는 중…</p>}>
        <OrderSheet params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function OrderSheet({
  params,
  searchParams,
}: Pick<Props, "params" | "searchParams">) {
  await io();
  const query = await searchParams;
  const fromOrders = query.from === "orders";
  // 주소를 직접 입력한 경우에도 배송정보 조회 전 관리자 권한을 확인한다.
  await requireAdmin();
  const { id, orderId } = await params;
  const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
  if (!uuid.test(id) || !uuid.test(orderId)) notFound();

  // 회원 ID와 주문 ID가 모두 일치하는 주문만 읽는다.
  const order = await getMemberOrder(id, orderId);
  if (!order) notFound();
  const numbers = await getOrderNumbers([order]);
  const total = numbers.get(order.id)?.monthly_total;
  const paid = order.status === "paid";

  return (
    <>
      <Link
        href={fromOrders ? "/admin/orders" : `/admin/members/${id}`}
        className="inline-block text-sm text-primary underline"
      >
        ← {fromOrders ? "주문관리로 돌아가기" : "회원 상세로 돌아가기"}
      </Link>
      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-muted p-5">
          <div>
            <h2 className="font-bold tabular-nums">
              주문번호 {numbers.get(order.id)?.number ?? "—"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {formatMemberDate(order.paid_at)}
              {total !== undefined && (
                <span className="mt-1 block">
                  해당 월 전체 주문 {total.toLocaleString("ko-KR")}건 (취소
                  포함)
                </span>
              )}
            </p>
          </div>
          <span className="rounded-md bg-card px-3 py-1 text-sm font-medium">
            {paid ? "결제 완료" : "주문 취소"}
          </span>
        </div>
        {/* 상품명이 바뀌어도 주문 당시 저장된 이름과 단가를 보여 준다. */}
        <ul className="divide-y divide-border px-5">
          {order.items.map((item, index) => (
            <li
              key={index}
              className="flex flex-wrap items-center justify-between gap-3 py-4"
            >
              <div className="min-w-0 wrap-anywhere">
                <p className="font-medium">{item.product_name}</p>
                <p className="text-sm text-muted-foreground">
                  {formatPrice(item.unit_price)} × {item.quantity}개
                </p>
              </div>
              <span className="font-semibold">
                {formatPrice(item.unit_price * item.quantity)}
              </span>
            </li>
          ))}
          {!order.items.length && (
            <li className="py-5">주문 상품 정보가 없습니다.</li>
          )}
        </ul>
        {order.discount_amount > 0 && (
          <p className="flex justify-between border-t border-border px-5 py-4">
            혜택 할인
            <span>-{formatPrice(order.discount_amount)}</span>
          </p>
        )}
        <p className="flex justify-between border-t border-border p-5 font-bold">
          {paid ? "총 결제 금액" : "취소 금액"}
          <span>{formatPrice(order.total_amount)}</span>
        </p>
      </section>
      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="mb-4 font-title text-lg">배송 정보</h2>
        <dl className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3 text-sm">
          <dt className="text-muted-foreground">받는 분</dt>
          <dd>{order.recipient_name}</dd>
          <dt className="text-muted-foreground">연락처</dt>
          <dd>{order.phone}</dd>
          <dt className="text-muted-foreground">배송지</dt>
          <dd className="wrap-anywhere">{order.address}</dd>
        </dl>
      </section>
    </>
  );
}
