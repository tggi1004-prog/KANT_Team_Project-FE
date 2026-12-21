import { Suspense } from "react";
import { CategorySalesCard, CategorySalesCardSkeleton } from "@/components/admin/CategorySalesCard";
import { DailyTrendCard, DailyTrendCardSkeleton } from "@/components/admin/DailyTrendCard";
import { PeriodFilter } from "@/components/admin/PeriodFilter";
import { RecentOrdersCard, RecentOrdersCardSkeleton } from "@/components/admin/RecentOrdersCard";
import { SummaryCards, SummaryCardsSkeleton } from "@/components/admin/SummaryCards";
import { TopProductsCard, TopProductsCardSkeleton } from "@/components/admin/TopProductsCard";
import { Skeleton } from "@/components/ui/skeleton";
import { resolveDashboardRange } from "@/lib/admin/range";

export default function AdminDashboardPage({ searchParams }: PageProps<"/admin">) {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-title text-2xl text-foreground">대시보드</h1>
        <p className="text-sm text-muted-foreground">
          기간을 바꾸면 요약 카드와 차트가 함께 바뀌어요
        </p>
      </div>

      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Dashboard({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  const range = await resolveDashboardRange(await searchParams);

  return (
    <>
      {/* 기간 선택: 오늘 / 최근 7일 / 최근 30일 + 날짜 범위 (URL ?range= 또는 ?from=&to=) */}
      <PeriodFilter preset={range.preset} from={range.from} to={range.to} />

      {/* 요약 카드: 전체 회원 수, 상품 수, 기간 주문 수, 매출 합계 */}
      <SummaryCards range={range} />

      {/* 일별 주문 수(선)·매출 추이(막대) 차트 */}
      <DailyTrendCard range={range} />

      {/* 카테고리별 판매 비율(도넛) · 인기 상품 TOP 5(가로 막대) 차트 */}
      <div className="grid gap-4 lg:grid-cols-2">
        <CategorySalesCard range={range} />
        <TopProductsCard range={range} />
      </div>

      {/* 최근 주문 5건 */}
      <RecentOrdersCard range={range} />
    </>
  );
}

function DashboardSkeleton() {
  return (
    <>
      <Skeleton className="h-8 w-full max-w-md" />
      <SummaryCardsSkeleton />
      <DailyTrendCardSkeleton />
      <div className="grid gap-4 lg:grid-cols-2">
        <CategorySalesCardSkeleton />
        <TopProductsCardSkeleton />
      </div>
      <RecentOrdersCardSkeleton />
    </>
  );
}
