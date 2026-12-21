"use client";

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatNumber } from "@/lib/format";
import type { DailyTrendPoint } from "@/lib/admin/daily-trend";

// 일별 주문 수(꺾은선)·매출(막대) 차트. recharts가 브라우저에서 그려서 클라이언트 컴포넌트로 둠.
// 데이터 조회·빈 상태·오류 처리는 서버 쪽 DailyTrendCard가 처리함.

const chartConfig = {
  revenue: { label: "매출(막대)", color: "var(--chart-1)" },
  orderCount: { label: "주문 수(선)", color: "var(--chart-2)" },
} satisfies ChartConfig;

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"] as const;

/** "2026-12-21" → "12.21" */
function formatMonthDay(date: string) {
  return date.slice(5).replace("-", ".");
}

/** "2026-12-21" → "월"(달력 날짜 기준이라 시간대와 무관) */
function weekdayOf(date: string) {
  return WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()];
}

/** 축 눈금용 짧은 금액: 1,250,000 → "125만", 45,000 → "4.5만"(소수 한 자리까지) */
function compactWon(value: number) {
  if (value >= 10_000)
    return `${formatNumber(Math.round(value / 1_000) / 10)}만`;
  return formatNumber(value);
}

/**
 * X축 눈금 날짜. 기간 길이에 따라 간격을 넓혀 겹치지 않게 함.
 * - 7일 이하: 전부
 * - 31일 이하: 약 8개가 되도록 며칠 간격
 * - 62일 이하: 7일 간격
 * - 그보다 길면: 매월 1일(월 단위)
 * 첫날은 항상 넣음. 좁은 화면에서는 recharts가 minTickGap으로 겹치는 눈금을 더 걸러 냄.
 */
function pickTicks(dates: string[]) {
  const n = dates.length;
  if (n > 62) {
    const monthStarts = dates.filter((date) => date.endsWith("-01"));
    return monthStarts[0] === dates[0]
      ? monthStarts
      : [dates[0], ...monthStarts];
  }
  const step = n <= 7 ? 1 : n <= 31 ? Math.ceil(n / 8) : 7;
  return dates.filter((_, index) => index % step === 0);
}

export function DailyTrendChart({ data }: { data: DailyTrendPoint[] }) {
  const ticks = pickTicks(data.map((point) => point.date));

  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-72 w-full">
      <ComposedChart
        data={data}
        margin={{ top: 8, right: 4, left: 4, bottom: 0 }}
      >
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="date"
          ticks={ticks}
          interval="preserveStart"
          tickFormatter={formatMonthDay}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          minTickGap={12}
        />
        <YAxis
          yAxisId="revenue"
          tickFormatter={compactWon}
          tickLine={false}
          axisLine={false}
          width={48}
          allowDecimals={false}
        />
        <YAxis
          yAxisId="orders"
          orientation="right"
          tickFormatter={(value: number) => `${value}건`}
          tickLine={false}
          axisLine={false}
          width={40}
          allowDecimals={false}
        />

        <ChartTooltip
          cursor={{ fill: "var(--muted)" }}
          content={({ active, payload }) => {
            const point = payload?.[0]?.payload as DailyTrendPoint | undefined;
            if (!active || !point) return null;
            return (
              <div className="grid min-w-36 gap-1 rounded-xl bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg ring-1 ring-foreground/5">
                <p className="font-medium">
                  {formatMonthDay(point.date)} ({weekdayOf(point.date)})
                </p>
                <p className="flex justify-between gap-4">
                  <span className="text-muted-foreground">주문</span>
                  <span className="tabular-nums">
                    {formatNumber(point.orderCount)}건
                  </span>
                </p>
                <p className="flex justify-between gap-4">
                  <span className="text-muted-foreground">매출</span>
                  <span className="tabular-nums">
                    {formatNumber(point.revenue)}원
                  </span>
                </p>
              </div>
            );
          }}
        />

        <Bar
          yAxisId="revenue"
          dataKey="revenue"
          fill="var(--color-revenue)"
          radius={[4, 4, 0, 0]}
          maxBarSize={32}
        />
        <Line
          yAxisId="orders"
          dataKey="orderCount"
          type="monotone"
          stroke="var(--color-orderCount)"
          strokeWidth={2}
          dot={
            data.length <= 31
              ? { r: 3, fill: "var(--color-orderCount)" }
              : false
          }
        />
      </ComposedChart>
    </ChartContainer>
  );
}
