"use client";

import { useState } from "react";
import { cn } from "cn";
import { Pencil } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import { saveBudget, useBudget } from "@/components/cart/useBudget";
import { BUDGET_MAX_DIGITS, getBudgetStatus, parseBudget } from "@/lib/budget";
import { formatPrice } from "@/lib/format";

type Props = {
  /** 지금 보는 상품을 담으면 늘어날 금액. 0이면 미리 보기를 그리지 않는다. */
  adding?: number;
  className?: string;
};

/** 장바구니에서 선택한 금액이 예산의 얼마인지 보여 주는 막대 */
export function BudgetBar({ adding = 0, className }: Props) {
  const { selectedTotal: total } = useCart();
  const budget = useBudget();
  const status = getBudgetStatus(total, budget);
  const next = adding > 0 ? getBudgetStatus(total + adding, budget) : null;

  return (
    <section
      aria-label="예산 게이지"
      className={cn("overflow-hidden rounded-xl border border-border bg-card", className)}
    >
      <div className="flex min-h-11 flex-wrap items-center justify-center gap-x-3 px-3 py-1 text-center">
        <p role="status" className={cn("font-bold", status?.over && "text-red-700")}>
          {!status
            ? "예산을 정해 볼까요?"
            : status.over
              ? `예산을 ${formatPrice(status.difference)} 넘었어요`
              : status.difference === 0
                ? "예산을 딱 맞게 채웠어요"
                : `예산이 ${formatPrice(status.difference)} 남았어요`}
        </p>
        <div className="flex items-center gap-1 text-sm tabular-nums text-muted-foreground">
          <span>
            <span className="sr-only">담은 금액 </span>
            {formatPrice(total)} /
          </span>
          <BudgetEditor budget={budget} />
        </div>
      </div>

      <div className="relative h-7 bg-muted" aria-hidden>
        {/* 이 상품을 담으면 늘어날 길이 */}
        {next && <Fill percent={next.percent} className={next.over ? "bg-red-600/30" : "bg-chart-5/50"} />}
        {status && (
          <Fill
            percent={status.percent}
            className={status.over ? "bg-red-600" : "bg-linear-to-r from-primary to-chart-5"}
          />
        )}
      </div>

      {next && (
        <p aria-live="polite" className="px-3 py-2 text-center text-sm">
          이 상품을 담으면{" "}
          <strong className={next.over ? "text-red-700" : "text-primary"}>
            {next.difference === 0
              ? "예산에 딱 맞아요"
              : `${formatPrice(next.difference)} ${next.over ? "넘어요" : "남아요"}`}
          </strong>
        </p>
      )}
    </section>
  );
}

function Fill({ percent, className }: { percent: number; className: string }) {
  return (
    <span
      className={cn(
        "absolute inset-y-0 left-0 transition-[width] duration-500 motion-reduce:transition-none",
        className,
      )}
      style={{ width: `${Math.min(percent, 100)}%` }}
    />
  );
}

function BudgetEditor({ budget }: { budget: number }) {
  const [editing, setEditing] = useState(false);

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="flex min-h-8 cursor-pointer items-center gap-1 hover:underline"
      >
        {budget > 0 ? formatPrice(budget) : "예산 입력"}
        <Pencil className="size-3.5" aria-hidden />
        {budget > 0 && <span className="sr-only">예산 바꾸기</span>}
      </button>
    );
  }
  return (
    <label className="flex min-h-8 items-center gap-1">
      <span className="sr-only">예산</span>
      <input
        autoFocus
        type="text"
        inputMode="numeric"
        maxLength={BUDGET_MAX_DIGITS}
        placeholder="0"
        value={budget === 0 ? "" : budget}
        onFocus={(event) => event.target.select()}
        onChange={(event) => saveBudget(parseBudget(event.target.value))}
        onBlur={() => setEditing(false)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === "Escape") setEditing(false);
        }}
        className="w-24 rounded border border-input bg-background px-2 py-0.5 text-right text-foreground"
      />
      원
    </label>
  );
}
