import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getMemberOrder } from "@/lib/members";
import { dateLabel, isOrderId, won } from "@/app/(users)/mypage/shared";
import Image from "next/image";
import { getOrderNumbers } from "@/lib/order-number";

type Props = { params: Promise<{ id: string }> };

export default function OrderComplete({ params }: Props) {
  return (
    <Suspense
      fallback={
        <p role="status" className="p-8 text-center">
          주문 정보를 불러오는 중…
        </p>
      }
    >
      <OrderCompleteContent params={params} />
    </Suspense>
  );
}

// 로그인 확인과 주문 조회가 끝날 때까지 위의 로딩 문구를 표시한다.
async function OrderCompleteContent({ params }: Props) {
  const member = await getCurrentUser();
  if (!member) redirect("/login");
  // URL에서 주문 번호를 꺼내고 UUID 형식이 잘못되면 DB 조회 전에 중단한다.
  const { id } = await params;
  if (!isOrderId(id)) notFound();

  // 다른 회원의 주문도 존재하지 않는 주문과 동일하게 처리한다.
  const order = await getMemberOrder(member.id, id);
  if (!order) notFound();
  const numbers = await getOrderNumbers([order]);

  return (
    <div className="max-w-xl mx-auto p-8 space-y-4">
      <h1 className="text-2xl text-center font-bold text-primary">
        주문이 완료되었습니다!
      </h1>
      <p className="text-center text-sm text-muted-foreground">
        나만의 방을 채우는 첫걸음, 방한칸과 함께해요.
      </p>
      <div>
        <Image
          src="/images/ui/order-room.webp"
          alt="결제 완료"
          width={1983}
          height={793}
          className="w-full h-auto rounded-xl"
        />
      </div>
      <div className=" bg-card border border-border rounded-xl p-2 px-4 shadow-sm">
        <h2 className="bg-muted/40 border-b border-border -mx-4 -mt-2 px-4 py-3 mb-2 text-xl font-bold rounded-t-xl">
          주문 정보
        </h2>
        <div className="flex items-center justify-between py-2">
          <span>주문 번호</span>
          <span>{numbers.get(order.id)?.number ?? "—"}</span>
        </div>
        <div className="flex items-center justify-between py-2">
          <span>결제일</span>
          <span>{dateLabel(order.paid_at)}</span>
        </div>
        <div className="flex items-center justify-between py-2">
          <span>주문 상품</span>
          <span>
            {order.items[0].product_name}
            {order.items.length > 1 ? ` 외 ${order.items.length - 1}개` : ""}
          </span>
        </div>
        {order.discount_amount > 0 && (
          <div className="flex items-center justify-between py-2">
            <span>혜택 할인</span>
            <span>-{won(order.discount_amount)}</span>
          </div>
        )}
        <div className="border-t border-border flex items-center justify-between pt-2 text-lg font-bold text-primary">
          <span>총 결제 금액</span>
          <span>{won(order.total_amount)}</span>
        </div>
      </div>
      <div className="flex gap-3 ">
        <Link
          href="/mypage/orders"
          className="flex-1 bg-amber-800/40 text-white rounded-lg text-center py-3"
        >
          주문 내역 보기
        </Link>
        <Link
          href="/products"
          className="flex-1 bg-primary text-white rounded-lg text-center py-3"
        >
          쇼핑 계속 하기
        </Link>
      </div>
    </div>
  );
}
