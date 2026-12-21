import Link from "next/link";

export default function MissingOrder() {
  return (
    <div className="py-8 text-center">
      <h1 className="mb-5 text-xl font-bold">주문을 찾을 수 없어요.</h1>
      <Link className="underline" href="/mypage/orders">주문 내역으로 돌아가기</Link>
    </div>
  );
}
