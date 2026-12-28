import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { getOrderNumbers } from "@/lib/order-number";
import { notFound } from "next/navigation";
import { requireMyPageAccount } from "@/app/(users)/mypage/requireMember";
import { getMemberOrder } from "@/lib/members";
import OrderProductImage from "../../_components/OrderProductImage";
import { ConfirmForm } from "../../_components/MemberForms";
import { dateLabel, isOrderId, won } from "../../shared";

export default function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p role="status">주문 상세를 불러오는 중…</p>}>
      <OrderContent params={params} />
    </Suspense>
  );
}

// 주문 상세로 이동할 때 세션과 주문 번호 조회가 끝날 때까지 위의 로딩 문구를 표시한다.
async function OrderContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await io();
  const { member } = await requireMyPageAccount();
  // URL에서 주문 번호를 꺼내고 UUID 형식이 잘못되면 DB 조회 전에 중단한다.
  const { id } = await params;
  if (!isOrderId(id)) notFound();

  // 다른 회원의 주문도 존재하지 않는 주문과 동일하게 처리한다.
  const order = await getMemberOrder(member.id, id);
  if (!order) notFound();
  const numbers = await getOrderNumbers([order]);

  return (
    <>
      <Link href="/mypage/orders" className="text-sm text-teal-800">
        ‹ 주문 내역
      </Link>
      <h1 className="mt-5 text-3xl font-bold">주문 상세</h1>
      <p className="mt-4 font-semibold">
        {dateLabel(order.paid_at)} ·{" "}
        {order.status === "paid" ? "결제 완료" : "취소 완료"}
      </p>
      <p className="mt-1 break-all text-sm text-stone-600">
        주문번호 {numbers.get(order.id)?.number ?? "—"}
      </p>
      <ul className="mt-6 divide-y divide-stone-200 border-y border-stone-200">
        {/* 주문 시점에 저장한 단가와 수량으로 각 상품의 결제 금액을 계산한다. */}
        {order.items.map((item, index) => (
          <li key={index} className="flex items-center gap-3 py-4">
            <OrderProductImage
              productId={item.product_id}
              imageUrl={item.image_url}
              name={item.product_name}
            />
            <div className="min-w-0 flex-1 wrap-anywhere">
              {item.product_name}
              <p className="text-sm text-stone-600">
                {won(item.unit_price)} × {item.quantity}개
              </p>
            </div>
            <strong className="shrink-0">
              {won(item.unit_price * item.quantity)}
            </strong>
          </li>
        ))}
      </ul>
      {order.discount_amount > 0 && (
        <p className="mt-6 flex justify-between">
          혜택 할인 <span>-{won(order.discount_amount)}</span>
        </p>
      )}
      {/* 취소된 주문도 원래 결제 금액을 보존하고 표시 문구만 변경한다. */}
      <p className="my-6 flex justify-between text-lg font-bold">
        {order.status === "paid" ? "총 결제 금액" : "취소 금액"}{" "}
        <span>{won(order.total_amount)}</span>
      </p>
      <h2 className="mb-2 font-bold">배송 정보</h2>
      <p>
        {order.recipient_name} · {order.phone}
      </p>
      <p className="wrap-break-word">{order.address}</p>
      {/* 결제 완료 상태에만 취소 버튼을 표시하며 서버에서도 상태를 재확인한다. */}
      {order.status === "paid" && <ConfirmForm orderId={order.id} />}
    </>
  );
}
