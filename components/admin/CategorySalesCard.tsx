import "server-only";
import { Suspense, type ReactNode } from "react";
import { CategoryDonutChart } from "@/components/admin/CategoryDonutChart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getCategorySales } from "@/lib/admin/category-sales";
import type { DashboardRange } from "@/lib/admin/range";

function CategorySalesShell({ children }: { children: ReactNode }) {
  return (
    <Card size="default">
      <CardHeader>
        <CardTitle>카테고리별 판매 비율</CardTitle>
        <CardDescription>판매 수량 기준</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function ChartSkeleton() {
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
      <Skeleton className="size-52 shrink-0 rounded-full" />
      <div className="grid w-full gap-2 sm:max-w-64">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-5 w-full" />
        ))}
      </div>
    </div>
  );
}

function ChartMessage({ children, alert }: { children: ReactNode; alert?: boolean }) {
  return (
    <div
      role={alert ? "alert" : undefined}
      className="flex h-52 items-center justify-center rounded-lg bg-muted/50 px-4 text-center text-sm text-muted-foreground"
    >
      {children}
    </div>
  );
}

async function CategorySalesContent({ range }: { range: DashboardRange }) {
  let data;
  try {
    data = await getCategorySales(range);
  } catch (error) {
    console.error("관리자 카테고리별 판매 수량 조회 실패:", error);
    return <ChartMessage alert>차트를 불러오지 못했어요. 잠시 후 새로고침해 주세요.</ChartMessage>;
  }

  if (data.length === 0) {
    return <ChartMessage>이 기간에는 결제 완료된 주문이 없어요</ChartMessage>;
  }

  return <CategoryDonutChart data={data} />;
}

export function CategorySalesCard({ range }: { range: DashboardRange }) {
  return (
    <CategorySalesShell>
      <Suspense key={`${range.from}~${range.to}`} fallback={<ChartSkeleton />}>
        <CategorySalesContent range={range} />
      </Suspense>
    </CategorySalesShell>
  );
}

export function CategorySalesCardSkeleton() {
  return (
    <CategorySalesShell>
      <ChartSkeleton />
    </CategorySalesShell>
  );
}
