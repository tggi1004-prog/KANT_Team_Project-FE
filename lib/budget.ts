// 예산 계산(화면용). DB 호출 없음.

/** 바텀 시트에서 바로 고를 수 있는 예산 */
export const BUDGET_PRESETS = [30000, 50000, 150000];
export const DEFAULT_BUDGET = 50000;

/** 담은 금액과 예산으로 막대 길이(0~100)와 남은 금액을 구합니다. 넘치면 remaining이 음수예요. */
export function getBudgetStatus(total: number, budget: number) {
  const rate = budget > 0 ? (total / budget) * 100 : 0;
  return {
    percent: Math.min(100, rate),
    remaining: budget - total,
    isOver: total > budget,
  };
}
