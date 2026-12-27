import { redirect } from "next/navigation";

// 기존 주문 내역 링크도 새 기본 화면으로 연결한다.
export default function MyOrders() {
  // 주문 상세 주소인 /mypage/orders/[id]는 별도 페이지에서 처리한다.
  redirect("/mypage");
}
