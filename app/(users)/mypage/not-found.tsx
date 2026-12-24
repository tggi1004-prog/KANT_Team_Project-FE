import Link from "next/link";

// 존재하지 않는 주문과 다른 회원의 주문에 동일한 안내를 표시한다.
export default function MissingOrder() {
  return (
    <div className="py-8 text-center">
      <h1 className="mb-5 text-xl font-bold">주문을 찾을 수 없어요.</h1>
      {/* 잘못된 주소에서도 본인 주문 목록으로 돌아갈 수 있도록 한다. */}
      <Link className="underline" href="/mypage/orders">주문 내역으로 돌아가기</Link>
    </div>
  );
}
