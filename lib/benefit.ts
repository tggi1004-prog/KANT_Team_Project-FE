// 담은 금액에 따른 혜택 할인. 화면에 보여 줄 때 쓰고, 실제 할인은 DB의 benefit_discount가 계산한다.
// 금액을 바꾸면 db/schema.sql의 benefit_discount도 함께 바꿔야 한다.

/** 담은 금액별 할인 혜택. 더해지지 않고 달성한 것 중 가장 큰 하나만 받습니다. */
export const BENEFITS = [
  { goal: 30000, discount: 1000 },
  { goal: 50000, discount: 3000 },
  { goal: 150000, discount: 20000 },
];

/** 담은 금액으로 달성한 단계와 다음 단계까지의 진행률(0~100), 할인을 뺀 결제 금액을 구합니다. */
export function getBenefitStatus(total: number) {
  const level = BENEFITS.filter(({ goal }) => total >= goal).length;
  const reached = level > 0 ? BENEFITS[level - 1] : null;
  const next = level < BENEFITS.length ? BENEFITS[level] : null;
  // 단계를 넘으면 줄자를 비우고, 다음 목표까지의 구간만 다시 잽니다.
  const start = reached?.goal ?? 0;
  const percent = next ? ((total - start) / (next.goal - start)) * 100 : 100;
  const discount = reached?.discount ?? 0;
  return { level, reached, next, percent, discount, payable: total - discount };
}
