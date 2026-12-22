<<<<<<< HEAD
// 가격을 "12,900원" 형태로 바꿉니다.
export function formatPrice(price: number) {
  return `${price.toLocaleString("ko-KR")}원`;
=======
// 관리자 화면 표시용 도우미(서버·클라이언트 양쪽에서 씀). DB 호출 없음.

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
>>>>>>> 76e4f3a01a58e689b2544389c2b82410aa966b1b
}
