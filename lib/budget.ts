<<<<<<< HEAD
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
=======
// 장바구니 예산 계산(C-07). 화면이나 저장소를 쓰지 않는 순수 함수만 둔다.

export const DEFAULT_BUDGET = 200_000;
export const BUDGET_MAX_DIGITS = 9;

/** 입력값에서 숫자만 읽는다. 비어 있거나 0이면 0(예산 없음)이다. */
export function parseBudget(text: string): number {
  return Number(text.replace(/\D/g, "").slice(0, BUDGET_MAX_DIGITS));
}

export type BudgetStatus = {
  over: boolean;
  /** 화면에 쓰는 비율. 예산을 넘으면 100보다 크다. */
  percent: number;
  /** 넘은 금액 또는 남은 금액 */
  difference: number;
};

/** 예산이 없으면 null */
export function getBudgetStatus(total: number, budget: number): BudgetStatus | null {
  if (budget <= 0) return null;
  const over = total > budget;
  const rate = (total / budget) * 100;
  return {
    over,
    // 조금 남았는데 100%, 조금 넘었는데 100%로 보이지 않게 나눠서 반올림한다.
    percent: over ? Math.ceil(rate) : Math.floor(rate),
    difference: Math.abs(budget - total),
  };
>>>>>>> d0cdc6514bc90a053b380c47cdacb4b103cfb8fa
}
