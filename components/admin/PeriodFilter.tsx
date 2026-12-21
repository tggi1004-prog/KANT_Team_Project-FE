"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarIcon } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { ko } from "react-day-picker/locale";
import { cn } from "@/lib/utils";
import { formatFullDate } from "@/lib/format";
import { Button, buttonVariants } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { RangePreset } from "@/lib/admin/range";

const PRESETS = [
  { value: "today", label: "오늘" },
  { value: "7d", label: "최근 7일" },
  { value: "30d", label: "최근 30일" },
] as const;

type Props = {
  preset: RangePreset;
  /** YYYY-MM-DD */
  from: string;
  /** YYYY-MM-DD */
  to: string;
};

// 달력은 브라우저 로컬 Date를 쓰므로, 시간대 영향 없이 연·월·일만 주고받음.
function toDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function toDateString(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** 기간 선택: 버튼 3개 + 날짜 범위. 기간은 URL 검색 파라미터로 서버에 넘긴다. */
export function PeriodFilter({ preset, from, to }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<DateRange | undefined>({
    from: toDate(from),
    to: toDate(to),
  });

  function applyRange() {
    if (!selected?.from) return;
    const start = toDateString(selected.from);
    const end = toDateString(selected.to ?? selected.from);
    setOpen(false);
    startTransition(() => router.push(`/admin?from=${start}&to=${end}`));
  }

  return (
    <div
      className="flex flex-wrap items-center gap-2"
      aria-busy={isPending}
      role="group"
      aria-label="기간 선택"
    >
      {PRESETS.map(({ value, label }) => (
        <Link
          key={value}
          href={`/admin?range=${value}`}
          aria-current={preset === value ? "true" : undefined}
          className={buttonVariants({
            variant: preset === value ? "default" : "outline",
            size: "sm",
          })}
        >
          {label}
        </Link>
      ))}

      <Popover
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          // 다시 열 때는 지금 보고 있는 기간으로 맞춤.
          if (nextOpen) setSelected({ from: toDate(from), to: toDate(to) });
        }}
      >
        <PopoverTrigger
          render={
            <Button
              variant={preset === "custom" ? "default" : "outline"}
              size="sm"
              className="tabular-nums cursor-pointer"
            />
          }
        >
          <CalendarIcon data-icon="inline-start" />
          {formatFullDate(from)} – {formatFullDate(to)}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-2">
          <Calendar
            mode="range"
            locale={ko}
            numberOfMonths={1}
            defaultMonth={selected?.from}
            selected={selected}
            onSelect={setSelected}
          />
          <div className="flex items-center justify-between gap-2 px-2 pb-1">
            <p className="text-xs text-muted-foreground tabular-nums">
              {selected?.from
                ? `${formatFullDate(toDateString(selected.from))} – ${formatFullDate(
                    toDateString(selected.to ?? selected.from),
                  )}`
                : "시작일을 골라 주세요"}
            </p>
            <Button size="sm" onClick={applyRange} disabled={!selected?.from}>
              적용
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      <span
        className={cn("text-xs text-muted-foreground", !isPending && "sr-only")}
        aria-live="polite"
      >
        {isPending ? "불러오는 중…" : ""}
      </span>
    </div>
  );
}
