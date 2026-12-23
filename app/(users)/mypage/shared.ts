// DB에서 발급한 UUID 형식만 주문 상세 조회에 사용한다.
export function isOrderId(id: string) {
  // UUID의 형식만 검사하며 본인 주문인지는 별도의 조회 조건으로 확인한다.
  return /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id);
}

// 서버의 시간대와 무관하게 한국 날짜를 기준으로 가입일과 결제일을 표시한다.
export function dateLabel(date: Date) {
  return date.toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" });
}

// DB에 원 단위 정수로 저장된 금액에 천 단위 구분 기호와 원을 붙인다.
export function won(amount: number) {
  return amount.toLocaleString("ko-KR") + "원";
}
