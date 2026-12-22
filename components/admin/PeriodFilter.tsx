"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarIcon } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { ko } from "react-day-picker/locale";
import { cn } from "@/lib/utils";
import { formatFullDate, formatShortDate } from "@/lib/format";
import { Button, buttonVariants } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { RangePreset } from "@/lib/admin/range";

const PRESETS = [
  { value: "today", label: "오늘" },
  { value: "7d", label: "최근 7일" },
  { value: "30d", label: "최근 30일" },
] as const;

const filterControlClass =
  "min-h-11 min-w-11 px-2 text-xs focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background md:min-h-9 md:px-3 md:text-sm";

const stickyControlClass =
  "focus-visible:border-transparent focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent";
const stickySelectedClass = "bg-primary-foreground text-primary hover:bg-primary-foreground";
const stickyUnselectedClass =
  "border-transparent bg-[color-mix(in_srgb,var(--primary)_86%,var(--primary-foreground))] text-primary-foreground hover:bg-[color-mix(in_srgb,var(--primary)_77%,var(--primary-foreground))] hover:text-primary-foreground aria-expanded:bg-primary-foreground aria-expanded:text-primary";

type Props = {
  preset: RangePreset;
  from: string; // YYYY-MM-DD
  to: string; // YYYY-MM-DD
};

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
  const fullRange = `${formatFullDate(from)} – ${formatFullDate(to)}`;
  const sameYear = from.slice(0, 4) === to.slice(0, 4);
  const compactRange = sameYear
    ? `${formatFullDate(from.slice(5))} – ${formatFullDate(to.slice(5))}`
    : `${formatShortDate(from)} – ${formatShortDate(to)}`;
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [stuck, setStuck] = useState(false);
  const markerRef = useRef<HTMLDivElement>(null);
  const filterRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<DateRange | undefined>({
    from: toDate(from),
    to: toDate(to),
  });

  useEffect(() => {
    const marker = markerRef.current;
    const filter = filterRef.current;
    if (!marker || !filter) return;

    const doc = filter.ownerDocument;
    const view = doc.defaultView;
    const update = () => {
      const markerTop = marker.getBoundingClientRect().top;
      const filterTop = filter.getBoundingClientRect().top;
      setStuck(filterTop - markerTop > 1);
    };

    update();
    doc.addEventListener("scroll", update, { passive: true });
    view?.addEventListener("resize", update);
    return () => {
      doc.removeEventListener("scroll", update);
      view?.removeEventListener("resize", update);
    };
  }, []);

  function applyRange() {
    if (!selected?.from) return;
    const start = toDateString(selected.from);
    const end = toDateString(selected.to ?? selected.from);
    setOpen(false);
    startTransition(() => router.push(`/admin?from=${start}&to=${end}`, { scroll: false }));
  }

  return (
    <>
      {/* stuck 판정이 맞으려면 -mb로 h-px와 page.tsx의 gap-6을, -translate-y-2로 필터의 -my-2를 상쇄해야 한다. */}
      <div
        ref={markerRef}
        aria-hidden="true"
        className="h-px shrink-0 -mb-[calc(--spacing(6)+1px)] -translate-y-2"
      />
      <div
        ref={filterRef}
        data-stuck={stuck}
        className={cn(
          "sticky top-(--header-height) z-10 -my-2 flex flex-wrap items-center justify-center gap-1.5 rounded-lg p-2",
          stuck && "bg-primary/91 shadow-sm",
        )}
        aria-busy={isPending}
        role="group"
        aria-label="기간 선택"
      >
        {PRESETS.map(({ value, label }) => (
          <Link
            key={value}
            href={`/admin?range=${value}`}
            scroll={false}
            aria-current={preset === value ? "true" : undefined}
            className={cn(
              buttonVariants({
                variant: preset === value ? "default" : "outline",
                size: "sm",
              }),
              filterControlClass,
              "md:px-4",
              stuck && stickyControlClass,
              stuck && (preset === value ? stickySelectedClass : stickyUnselectedClass),
            )}
          >
            {label}
          </Link>
        ))}

        <Popover
          open={open}
          onOpenChange={(nextOpen) => {
            setOpen(nextOpen);
            if (nextOpen) setSelected({ from: toDate(from), to: toDate(to) });
          }}
        >
          <PopoverTrigger
            render={
              <Button
                variant={preset === "custom" ? "default" : "outline"}
                size="sm"
                aria-label={fullRange}
                aria-current={preset === "custom" ? "true" : undefined}
                className={cn(
                  filterControlClass,
                  "cursor-pointer tabular-nums",
                  stuck && stickyControlClass,
                  stuck && (preset === "custom" ? stickySelectedClass : stickyUnselectedClass),
                )}
              />
            }
          >
            <CalendarIcon data-icon="inline-start" className="hidden md:block" />
            <span className="md:hidden">{compactRange}</span>
            <span className="hidden md:inline">{fullRange}</span>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto max-w-[calc(100vw-1rem)] p-2">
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
              <Button
                size="sm"
                className={filterControlClass}
                onClick={applyRange}
                disabled={!selected?.from}
              >
                적용
              </Button>
            </div>
          </PopoverContent>
        </Popover>

        <span
          className={cn(
            "text-xs text-muted-foreground",
            stuck && "rounded-sm bg-background px-1",
            !isPending && "sr-only",
          )}
          aria-live="polite"
        >
          {isPending ? "불러오는 중…" : ""}
        </span>
      </div>
    </>
  );
}
