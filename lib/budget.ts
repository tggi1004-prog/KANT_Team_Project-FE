// 예산·혜택 계산(화면용). DB 호출 없음.

/** 장바구니 게이지의 기본 예산 (CartProvider에서 사용) */
export const DEFAULT_BUDGET = 50000;

/** 담은 금액별 할인 혜택. 더해지지 않고 달성한 것 중 가장 큰 하나만 받습니다. */
export const BENEFITS = [
  { goal: 30000, discount: 1000 },
  { goal: 50000, discount: 3000 },
  { goal: 150000, discount: 20000 },
];

/** 담은 금액으로 달성한 단계와 다음 단계까지의 진행률(0~100)을 구합니다. */
export function getBenefitStatus(total: number) {
  const level = BENEFITS.filter(({ goal }) => total >= goal).length;
  const reached = level > 0 ? BENEFITS[level - 1] : null;
  const next = level < BENEFITS.length ? BENEFITS[level] : null;
  // 단계를 넘으면 줄자를 비우고, 다음 목표까지의 구간만 다시 잽니다.
  const start = reached?.goal ?? 0;
  const percent = next ? ((total - start) / (next.goal - start)) * 100 : 100;
  return { level, reached, next, percent };
}
