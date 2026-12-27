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
}
