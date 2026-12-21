import "server-only";
import { Suspense, type ReactNode } from "react";
import { DailyTrendChart } from "@/components/admin/DailyTrendChart";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getDailyTrend } from "@/lib/admin/daily-trend";
import type { DashboardRange } from "@/lib/admin/range";

function DailyTrendShell({ children }: { children: ReactNode }) {
  return (
    <Card size="default">
      <CardHeader className="flex flex-wrap justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 space-y-1.5">
          <CardTitle>일별 주문 수·매출 추이</CardTitle>
          <CardDescription>
            주문 수는 취소 포함 · 매출은 취소 제외
          </CardDescription>
        </div>

        <ul
          aria-label="차트 범례"
          className="ml-auto flex flex-wrap justify-end gap-x-3 gap-y-1 text-xs text-muted-foreground"
        >
          <li className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-xs bg-chart-1"
            />
            매출(막대)
          </li>
          <li className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-0.5 w-3 rounded-full bg-chart-2"
            />
            주문 수(선)
          </li>
        </ul>
      </CardHeader>

      <CardContent>{children}</CardContent>
    </Card>
  );
}

function ChartSkeleton() {
  return <Skeleton className="h-72 w-full" />;
}

function ChartMessage({
  children,
  alert,
}: {
  children: ReactNode;
  alert?: boolean;
}) {
  return (
    <div
      role={alert ? "alert" : undefined}
      className="flex h-72 items-center justify-center rounded-2xl bg-muted/50 px-4 text-center text-sm text-muted-foreground"
    >
      {children}
    </div>
  );
}

async function DailyTrendContent({ range }: { range: DashboardRange }) {
  let data;
  try {
    data = await getDailyTrend(range);
  } catch (error) {
    console.error("관리자 일별 추이 조회 실패:", error);
    return (
      <ChartMessage alert>
        차트를 불러오지 못했어요. 잠시 후 새로고침해 주세요.
      </ChartMessage>
    );
  }

  // 주문 수는 취소 포함이므로 주문이 한 건도 없을 때만 빈 상태로 표시함
  if (data.every((point) => point.orderCount === 0)) {
    return <ChartMessage>이 기간에는 주문이 없어요</ChartMessage>;
  }

  return <DailyTrendChart data={data} />;
}

export function DailyTrendCard({ range }: { range: DashboardRange }) {
  return (
    <DailyTrendShell>
      <Suspense key={`${range.from}~${range.to}`} fallback={<ChartSkeleton />}>
        <DailyTrendContent range={range} />
      </Suspense>
    </DailyTrendShell>
  );
}

/** 첫 진입 때 검색 파라미터를 읽기 전 보여줄 로딩 카드 */
export function DailyTrendCardSkeleton() {
  return (
    <DailyTrendShell>
      <ChartSkeleton />
    </DailyTrendShell>
  );
}
