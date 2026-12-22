import "server-only";
import { Suspense, type ReactNode } from "react";
import { TopProductsChart } from "@/components/admin/TopProductsChart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getTopProducts } from "@/lib/admin/top-products";
import type { DashboardRange } from "@/lib/admin/range";

function TopProductsShell({ children }: { children: ReactNode }) {
  return (
    <Card size="default">
      <CardHeader>
        <CardTitle>인기 상품 TOP 5</CardTitle>
        <CardDescription>판매 수량 기준</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function ChartSkeleton() {
  return (
    <div className="grid gap-4 py-1">
      {Array.from({ length: 5 }, (_, index) => (
        <Skeleton key={index} className="h-7 w-full" />
      ))}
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

async function TopProductsContent({ range }: { range: DashboardRange }) {
  let data;
  try {
    data = await getTopProducts(range);
  } catch (error) {
    console.error("관리자 인기 상품 TOP 5 조회 실패:", error);
    return <ChartMessage alert>차트를 불러오지 못했어요. 잠시 후 새로고침해 주세요.</ChartMessage>;
  }

  if (data.length === 0) {
    return <ChartMessage>이 기간에는 결제 완료된 주문이 없어요</ChartMessage>;
  }

  return <TopProductsChart data={data} />;
}

export function TopProductsCard({ range }: { range: DashboardRange }) {
  return (
    <TopProductsShell>
      <Suspense key={`${range.from}~${range.to}`} fallback={<ChartSkeleton />}>
        <TopProductsContent range={range} />
      </Suspense>
    </TopProductsShell>
  );
}

export function TopProductsCardSkeleton() {
  return (
    <TopProductsShell>
      <ChartSkeleton />
    </TopProductsShell>
  );
}
