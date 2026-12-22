import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getMemberOrders } from "@/lib/members";
import { dateLabel, won } from "../shared";

export default async function MyOrders() {
  const member = await getCurrentUser();
  if (!member) redirect("/login");
  const orders = await getMemberOrders(member.id);

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">주문 내역</h1>
      {orders.length === 0 && (
        <div className="py-12 text-center">
          <p className="mb-6 text-stone-600">아직 주문한 꿀템이 없어요.</p>
          <Link href="/products" className="font-bold text-teal-800 underline">꿀템 둘러보기</Link>
        </div>
      )}
      <ul className="mt-4 divide-y divide-stone-200">
        {orders.map((order) => (
          <li key={order.id}>
            <Link href={`/mypage/orders/${order.id}`} className="block py-6 hover:text-teal-800">
              <div className="flex justify-between text-sm text-stone-600">
                <span>{dateLabel(order.paid_at)}</span>
                <span>{order.status === "paid" ? "결제 완료" : "취소 완료"}</span>
              </div>
              <div className="mt-3 flex flex-wrap justify-between gap-2 font-bold">
                <span>{order.first_name ?? "주문 상세"}{order.count > 1 && ` 외 ${order.count - 1}종`}</span>
                <span>{won(order.total_amount)} ›</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
