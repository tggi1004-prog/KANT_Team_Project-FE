// DB에서 발급한 UUID 형식만 주문 상세 조회에 사용한다.
export function isOrderId(id: string) {
  return /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id);
}

export function dateLabel(date: Date) {
  return date.toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" });
}

export function won(amount: number) {
  return amount.toLocaleString("ko-KR") + "원";
}
