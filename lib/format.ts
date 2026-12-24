// 화면 표시용 도우미(서버·클라이언트 양쪽에서 씀). DB 호출 없음.

/** 12900 → "12,900원" */
export function formatPrice(price: number) {
  return `${price.toLocaleString("ko-KR")}원`;
}

/** 1234567 → "1,234,567" */
export function formatNumber(value: number) {
  return value.toLocaleString("ko-KR");
}

/** "2026-12-21" → "2026.12.21" */
export function formatFullDate(date: string) {
  return date.replaceAll("-", ".");
}

/** "2026-12-21" → "26.12.21" */
export function formatShortDate(date: string) {
  return date.slice(2).replaceAll("-", ".");
}
