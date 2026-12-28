"use client";

import { Cell, Label, Pie, PieChart } from "recharts";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import { formatNumber } from "@/lib/format";
import type { CategorySlice } from "@/lib/admin/category-sales";

const CATEGORY_LABELS: Record<CategorySlice["category"], string> = {
  storage: "수납",
  kitchen: "주방",
  "bath-cleaning": "욕실·청소",
  lighting: "조명",
  furniture: "가구",
  living: "생활",
  fabric: "패브릭",
  other: "기타",
  unknown: "삭제된 상품",
};

// 범주 구분을 위해 관리자 차트 토큰 대신 hue가 다른 팔레트를 쓴다.
const COLORS = [
  "var(--chart-cat-1)",
  "var(--chart-cat-2)",
  "var(--chart-cat-3)",
  "var(--chart-cat-4)",
  "var(--chart-cat-5)",
];
const OTHER_COLOR = "var(--chart-cat-other)";

type Slice = CategorySlice & { label: string; percent: number; color: string };

export function CategoryDonutChart({ data }: { data: CategorySlice[] }) {
  const total = data.reduce((sum, slice) => sum + slice.quantity, 0);
  const slices: Slice[] = data.map((slice, index) => ({
    ...slice,
    label: CATEGORY_LABELS[slice.category] ?? slice.category,
    percent: total > 0 ? (slice.quantity / total) * 100 : 0,
    color: slice.category === "other" ? OTHER_COLOR : COLORS[index % COLORS.length],
  }));
  const chartConfig = Object.fromEntries(
    slices.map((slice) => [slice.category, { label: slice.label, color: slice.color }]),
  ) satisfies ChartConfig;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
      <ChartContainer config={chartConfig} className="aspect-square h-52 shrink-0">
        <PieChart>
          <ChartTooltip
            content={({ active, payload }) => {
              const slice = payload?.[0]?.payload as Slice | undefined;
              if (!active || !slice) return null;
              return (
                <div className="grid gap-1 rounded-xl bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg ring-1 ring-foreground/5">
                  <p className="font-medium">{slice.label}</p>
                  <p className="tabular-nums">
                    {formatNumber(slice.quantity)}개 · {slice.percent.toFixed(1)}%
                  </p>
                </div>
              );
            }}
          />

          <Pie
            data={slices}
            dataKey="quantity"
            nameKey="label"
            innerRadius="62%"
            outerRadius="95%"
            strokeWidth={2}
            stroke="var(--card)"
          >
            {slices.map((slice) => (
              <Cell key={slice.category} fill={slice.color} />
            ))}
            <Label
              content={({ viewBox }) => {
                if (!viewBox || !("cx" in viewBox)) return null;
                const { cx, cy } = viewBox;
                return (
                  <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle">
                    <tspan x={cx} y={(cy ?? 0) - 10} className="fill-muted-foreground text-xs">
                      총 판매
                    </tspan>
                    <tspan
                      x={cx}
                      y={(cy ?? 0) + 12}
                      className="fill-foreground text-base font-bold"
                    >
                      {formatNumber(total)}개
                    </tspan>
                  </text>
                );
              }}
            />
          </Pie>
        </PieChart>
      </ChartContainer>

      <ul aria-label="카테고리별 판매 수량" className="grid w-full gap-2 text-sm sm:max-w-64">
        {slices.map((slice) => (
          <li key={slice.category} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-2.5 shrink-0 rounded-xs"
              style={{ backgroundColor: slice.color }}
            />
            <span className="min-w-0 flex-1 truncate">{slice.label}</span>
            <span className="tabular-nums">{formatNumber(slice.quantity)}개</span>
            <span className="w-9 text-right text-muted-foreground tabular-nums">
              {Math.round(slice.percent)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
