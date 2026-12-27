"use client";

import { useState } from "react";
import { Drawer } from "@base-ui/react/drawer";
import { ChevronUp, X } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import { BUDGET_PRESETS, getBudgetStatus } from "@/lib/budget";
import { formatPrice } from "@/lib/format";
import styles from "./BudgetSheet.module.css";

/** 화면 아래에 붙는 예산 막대. 누르면 예산을 정하는 바텀 시트가 열립니다. */
export default function BudgetSheet() {
  const { selectedTotal, budget } = useCart();
  const { remaining, isOver } = getBudgetStatus(selectedTotal, budget);

  return (
    <Drawer.Root>
      {/* sticky라서 페이지 맨 아래 내용을 가리지 않습니다. */}
      <div className="sticky bottom-0 z-40 border-t border-border bg-popover pb-[env(safe-area-inset-bottom,0px)] shadow-[0_-4px_16px_rgb(43_42_28/8%)]">
        <Drawer.Trigger className="mx-auto block w-full max-w-6xl cursor-pointer px-4 py-3 text-left">
          <span className="mb-2 flex items-center justify-between gap-3 text-sm">
            <span>
              <strong className="font-title text-base">
                {formatPrice(selectedTotal)}
              </strong>
              <span className="text-muted-foreground">
                {" "}
                / {formatPrice(budget)}
              </span>
            </span>
            <span className="flex items-center gap-1">
              <span className={isOver ? "font-bold text-secondary" : ""}>
                {isOver
                  ? `${formatPrice(-remaining)} 넘었어요`
                  : `${formatPrice(remaining)} 남았어요`}
              </span>
              <ChevronUp size={18} aria-hidden="true" />
            </span>
          </span>
          <Ruler total={selectedTotal} budget={budget} className="h-3" />
          <span className="sr-only">예산 정하기</span>
        </Drawer.Trigger>
      </div>

      <Drawer.Portal>
        <Drawer.Backdrop className={styles.backdrop} />
        <Drawer.Viewport className="fixed inset-0 z-50 flex items-end justify-center">
          <Drawer.Popup
            className={`${styles.popup} rounded-t-3xl bg-popover px-5 pt-3 text-popover-foreground shadow-xl outline-none sm:px-8`}
          >
            <div className="mx-auto h-1 w-12 rounded-full bg-input" />
            <Drawer.Content className="relative mx-auto w-full max-w-4xl pt-6">
              <BudgetForm />
              <Drawer.Close
                aria-label="닫기"
                className="absolute -right-2 top-3 grid size-11 cursor-pointer place-items-center rounded-full hover:bg-muted"
              >
                <X size={20} aria-hidden="true" />
              </Drawer.Close>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

function BudgetForm() {
  const { selectedTotal, budget, setBudget } = useCart();
  const { remaining, isOver } = getBudgetStatus(selectedTotal, budget);
  // 직접 입력 칸의 글자. 비어 있으면 버튼으로 고른 상태입니다.
  const [draft, setDraft] = useState(() =>
    BUDGET_PRESETS.includes(budget) || budget === 0 ? "" : String(budget),
  );

  function editDraft(input: string) {
    const digits = input.replace(/\D/g, "").slice(0, 8);
    setDraft(digits);
    if (Number(digits) > 0) setBudget(Number(digits));
  }

  return (
    <>
      <Drawer.Title className="pr-10 font-title text-2xl leading-snug sm:text-4xl sm:leading-snug">
        이번 달 자취 예산,
        <br />
        얼마로 시작할까요?
      </Drawer.Title>
      <Drawer.Description className="mt-3 text-sm break-keep text-muted-foreground sm:text-base">
        예산을 정하고 담아 보세요. 줄자가 늘어나는 만큼 쓰고 있는 거예요.
      </Drawer.Description>

      <div className="mt-5 flex flex-wrap gap-2">
        {BUDGET_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            aria-pressed={draft === "" && budget === preset}
            onClick={() => {
              setDraft("");
              setBudget(preset);
            }}
            className="h-11 cursor-pointer rounded-full border border-foreground/50 px-4 text-sm font-bold transition-colors hover:bg-muted aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background"
          >
            {preset / 10000}만 원
          </button>
        ))}
        <label
          className={`flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-bold ${
            draft ? "border-2 border-foreground" : "border-foreground/50"
          }`}
        >
          직접 입력
          {/* 16px보다 작으면 iOS가 입력할 때 화면을 확대합니다. */}
          <input
            type="text"
            inputMode="numeric"
            placeholder="80000"
            value={draft}
            onChange={(event) => editDraft(event.target.value)}
            className="w-20 border-b border-foreground/50 bg-transparent text-base font-normal tabular-nums placeholder:text-muted-foreground/70"
          />
        </label>
      </div>

      <Ruler total={selectedTotal} budget={budget} className="mt-6 h-12" />
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4">
        <strong className="font-title text-2xl">
          {formatPrice(selectedTotal)}
        </strong>
        <p
          aria-live="polite"
          className={`text-sm ${isOver ? "font-bold text-secondary" : "text-muted-foreground"}`}
        >
          {isOver
            ? `목표 ${formatPrice(budget)}보다 ${formatPrice(-remaining)} 넘었어요`
            : `목표 ${formatPrice(budget)} 중 ${formatPrice(remaining)} 남았어요`}
        </p>
      </div>
    </>
  );
}

// 금액은 옆에 글자로도 나오므로 화면 읽기 프로그램에서는 건너뜁니다.
function Ruler({
  total,
  budget,
  className,
}: {
  total: number;
  budget: number;
  className: string;
}) {
  const { percent, isOver } = getBudgetStatus(total, budget);

  return (
    <span
      aria-hidden="true"
      className={`block overflow-hidden rounded-sm border-r-2 border-dashed border-r-foreground/50 bg-white ring-1 ring-input ${className}`}
    >
      <span
        className={`block h-full ${styles.tape} ${isOver ? styles.over : ""}`}
        style={{ width: `${isOver ? 100 : percent}%` }}
      />
    </span>
  );
}
