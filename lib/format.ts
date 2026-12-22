// 가격을 "12,900원" 형태로 바꿉니다.
export function formatPrice(price: number) {
  return `${price.toLocaleString("ko-KR")}원`;
}
