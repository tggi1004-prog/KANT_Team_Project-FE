import "server-only";
import { Suspense, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatNumber } from "@/lib/format";
import type { DashboardRange } from "@/lib/admin/range";
import { getRecentOrders, type RecentOrder } from "@/lib/admin/recent-orders";

const STATUS_LABELS: Record<RecentOrder["status"], string> = {
  paid: "결제 완료",
  cancelled: "취소",
};

function RecentOrdersShell({ children }: { children: ReactNode }) {
  return (
    <Card size="default">
      {/* TODO: 관리자 주문 관리 페이지가 생기면 전체 보기 링크 추가 */}
      <CardHeader>
        <CardTitle>최근 주문</CardTitle>
        <CardDescription>선택 기간 최신 5건 · 취소 포함</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function TableSkeleton() {
  return (
    <div className="grid gap-3 py-1">
      {Array.from({ length: 6 }, (_, index) => (
        <Skeleton key={index} className="h-7 w-full" />
      ))}
    </div>
  );
}

function TableMessage({ children, alert }: { children: ReactNode; alert?: boolean }) {
  return (
    <div
      role={alert ? "alert" : undefined}
      className="flex h-40 items-center justify-center rounded-lg bg-muted/50 px-4 text-center text-sm text-muted-foreground"
    >
      {children}
    </div>
  );
}

function itemSummary(order: RecentOrder) {
  if (!order.firstItemName) return "-";
  if (order.itemCount <= 1) return order.firstItemName;
  return `${order.firstItemName} 외 ${order.itemCount - 1}건`;
}

async function RecentOrdersContent({ range }: { range: DashboardRange }) {
  let orders;
  try {
    orders = await getRecentOrders(range);
  } catch (error) {
    console.error("관리자 최근 주문 조회 실패:", error);
    return <TableMessage alert>주문을 불러오지 못했어요. 잠시 후 새로고침해 주세요.</TableMessage>;
  }

  if (orders.length === 0) {
    return <TableMessage>이 기간에는 주문이 없어요</TableMessage>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="max-sm:hidden">주문번호</TableHead>
          <TableHead>회원</TableHead>
          <TableHead className="max-md:hidden">상품</TableHead>
          <TableHead className="text-right">금액</TableHead>
          <TableHead>상태</TableHead>
          <TableHead className="text-right max-sm:hidden">주문 시각</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map((order) => (
          <TableRow key={order.id}>
            <TableCell className="font-mono text-xs max-sm:hidden" title={order.id}>
              {order.id.slice(-8)}
            </TableCell>
            <TableCell>
              <span className="block">{order.nickname}</span>
              <span className="block text-xs text-muted-foreground tabular-nums sm:hidden">
                {order.orderedAt}
              </span>
            </TableCell>
            <TableCell className="max-w-64 truncate max-md:hidden">{itemSummary(order)}</TableCell>
            <TableCell className="text-right tabular-nums">
              {formatNumber(order.totalAmount)}원
            </TableCell>
            <TableCell>
              <Badge variant={order.status === "paid" ? "default" : "destructive"}>
                {STATUS_LABELS[order.status]}
              </Badge>
            </TableCell>
            <TableCell className="text-right text-muted-foreground tabular-nums max-sm:hidden">
              {order.orderedAt}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function RecentOrdersCard({ range }: { range: DashboardRange }) {
  return (
    <RecentOrdersShell>
      <Suspense key={`${range.from}~${range.to}`} fallback={<TableSkeleton />}>
        <RecentOrdersContent range={range} />
      </Suspense>
    </RecentOrdersShell>
  );
}

export function RecentOrdersCardSkeleton() {
  return (
    <RecentOrdersShell>
      <TableSkeleton />
    </RecentOrdersShell>
  );
}
