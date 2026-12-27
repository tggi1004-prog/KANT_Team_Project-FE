"use client";

import { saveBudget, useBudget } from "@/components/cart/useBudget";
import { BUDGET_MAX_DIGITS, getBudgetStatus, parseBudget } from "@/lib/budget";
import { formatPrice } from "@/lib/format";

/** 선택한 상품 합계가 예산의 얼마인지 보여 준다. 예산은 이 브라우저에 저장한다. */
export function BudgetGauge({ total }: { total: number }) {
  const budget = useBudget();
  const status = getBudgetStatus(total, budget);

  return (
    <div className="mt-3 border border-border rounded-lg p-3 -mx-3 bg-muted/20">
      <label className="flex items-center gap-1 font-bold text-sm">
        예산 설정
        <input
          className="w-24 rounded border border-input bg-card px-2 py-1 text-right"
          type="text"
          inputMode="numeric"
          maxLength={BUDGET_MAX_DIGITS}
          placeholder="0"
          value={budget === 0 ? "" : budget}
          onChange={(event) => saveBudget(parseBudget(event.target.value))}
        />
        원
      </label>
      {status && (
        <>
          <div className="mt-2 flex items-center gap-3">
            <div className="flex-1 h-3 bg-muted rounded-full overflow-hidden" aria-hidden>
              <div
                className={`h-full ${status.over ? "bg-red-600" : "bg-amber-800"}`}
                style={{ width: `${Math.min(status.percent, 100)}%` }}
              />
            </div>
            <span
              className={`rounded-full px-1 text-xs ${status.over ? "bg-red-600/10 font-bold text-red-700" : "bg-amber-600/20 text-amber-800"}`}
            >
              {status.percent.toLocaleString()}%
            </span>
          </div>
          <p className="mt-1 text-sm text-stone-700">
            {formatPrice(total)} / {formatPrice(budget)}
          </p>
        </>
      )}
      <p
        role="status"
        className={`mt-1 text-sm ${status?.over ? "font-bold text-red-700" : "text-stone-700"}`}
      >
        {!status
          ? "예산을 입력하면 얼마나 썼는지 알려 드려요."
          : status.over
            ? `예산을 ${formatPrice(status.difference)} 넘었어요.`
            : status.difference === 0
              ? "예산을 딱 맞게 채웠어요."
              : `예산이 ${formatPrice(status.difference)} 남았어요.`}
      </p>
    </div>
  );
}
