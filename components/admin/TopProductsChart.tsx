"use client";

import { Bar, BarChart, Cell, LabelList, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatNumber } from "@/lib/format";
import type { TopProduct } from "@/lib/admin/top-products";

const chartConfig = {
  quantity: { label: "판매 수량" },
} satisfies ChartConfig;

const RANK_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

const ROW_HEIGHT = 44;
const CHART_MARGIN_Y = 4;

export function TopProductsChart({ data }: { data: TopProduct[] }) {
  const height = data.length * ROW_HEIGHT + CHART_MARGIN_Y * 2;

  return (
    <div className="flex w-full gap-2" style={{ height }}>
      <ol
        aria-label="인기 상품 순위"
        className="w-32 shrink-0"
        style={{ paddingBlock: CHART_MARGIN_Y }}
      >
        {data.map((product) => (
          // TODO: 관리자 상품 관리 페이지가 생기면 각 순위 항목을 해당 상품 관리 화면으로 연결
          <li key={product.rank} className="flex items-center" style={{ height: ROW_HEIGHT }}>
            <Tooltip>
              <TooltipTrigger
                delay={100}
                render={<span tabIndex={0} />}
                className="block w-full truncate rounded-sm text-left text-xs text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {product.rank}. {product.name}
              </TooltipTrigger>
              <TooltipContent side="top" align="start">
                {product.rank}위 · {product.name}
              </TooltipContent>
            </Tooltip>
          </li>
        ))}
      </ol>

      <ChartContainer config={chartConfig} className="aspect-auto h-full min-w-0 flex-1">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: CHART_MARGIN_Y, right: 40, left: 0, bottom: CHART_MARGIN_Y }}
        >
          <XAxis type="number" dataKey="quantity" hide allowDecimals={false} />
          <YAxis type="category" dataKey="rank" hide />
          <ChartTooltip
            cursor={{ fill: "var(--muted)" }}
            content={({ active, payload }) => {
              const product = payload?.[0]?.payload as TopProduct | undefined;
              if (!active || !product) return null;
              return (
                <div className="grid max-w-64 gap-1 rounded-xl bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg ring-1 ring-foreground/5">
                  <p className="font-medium">
                    {product.rank}위 · {product.name}
                  </p>
                  <p className="tabular-nums">판매 {formatNumber(product.quantity)}개</p>
                </div>
              );
            }}
          />
          <Bar dataKey="quantity" radius={4} barSize={20}>
            {data.map((product, index) => (
              <Cell key={product.rank} fill={RANK_COLORS[index % RANK_COLORS.length]} />
            ))}
            <LabelList
              dataKey="quantity"
              position="right"
              formatter={(value) => `${formatNumber(Number(value))}개`}
              className="fill-foreground text-xs"
            />
          </Bar>
        </BarChart>
      </ChartContainer>
    </div>
  );
}
