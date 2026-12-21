import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getMemberOrder } from "@/lib/members";
import { ConfirmForm } from "../../_components/MemberForms";
import { dateLabel, isOrderId, won } from "../../shared";

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const member = await getCurrentUser();
  if (!member) redirect("/login");
  const { id } = await params;
  if (!isOrderId(id)) notFound();

  // 다른 회원의 주문도 존재하지 않는 주문과 동일하게 처리한다.
  const order = await getMemberOrder(member.id, id);
  if (!order) notFound();

  return (
    <>
      <Link href="/mypage/orders" className="text-sm text-teal-800">‹ 주문 내역</Link>
      <h1 className="mt-5 text-3xl font-bold">주문 상세</h1>
      <p className="mt-4 font-semibold">
        {dateLabel(order.paid_at)} · {order.status === "paid" ? "결제 완료" : "취소 완료"}
      </p>
      <p className="mt-1 break-all text-sm text-stone-600">주문번호 {order.id}</p>
      <ul className="mt-6 divide-y divide-stone-200 border-y border-stone-200">
        {order.items.map((item, index) => (
          <li key={index} className="flex justify-between gap-4 py-4">
            <div>{item.product_name}
              <p className="text-sm text-stone-600">{won(item.unit_price)} × {item.quantity}개</p>
            </div>
            <strong className="shrink-0">{won(item.unit_price * item.quantity)}</strong>
          </li>
        ))}
      </ul>
      <p className="my-6 flex justify-between text-lg font-bold">
        {order.status === "paid" ? "총 결제 금액" : "취소 금액"} <span>{won(order.total_amount)}</span>
      </p>
      <h2 className="mb-2 font-bold">배송 정보</h2>
      <p>{order.recipient_name} · {order.phone}</p>
      <p className="break-words">{order.address}</p>
      {order.status === "paid" && <ConfirmForm orderId={order.id} />}
    </>
  );
}
