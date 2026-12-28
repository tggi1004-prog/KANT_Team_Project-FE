import { countAdminOrders, listAdminOrders } from "@/lib/admin/orders";
import { getOrderNumbers } from "@/lib/order-number";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPrice } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminOrdersPage({
  searchParams,
}: PageProps<"/admin/orders">) {
  const params = await searchParams;
  const requestedStatus = first(params.status);
  const status =
    requestedStatus === "paid" || requestedStatus === "cancelled"
      ? requestedStatus
      : "";
  const requested = Number(first(params.page));
  const page =
    Number.isSafeInteger(requested) && requested >= 1 ? requested : 1;
  const { items, total, totalPages, current } = await listAdminOrders(
    page,
    status,
  );
  const numbers = await getOrderNumbers(items);
  const counts = await countAdminOrders();
  const pageNumbers = [];
  for (let i = 1; i <= totalPages; i++) {
    pageNumbers.push(i);
  }
  return (
    <>
      <div className="flex flex-col gap-6 p-4 md:p-6">
        <h1 className="font-title text-2xl text-foreground">주문관리</h1>
        <nav className="flex gap-2">
          <Link
            href="/admin/orders"
            className={
              status === ""
                ? "rounded-full bg-foreground text-background px-4 py-1.5 text-sm"
                : "rounded-full border border-border px-4 py-1.5 text-sm"
            }
          >
            전체 {counts.total}
          </Link>
          <Link
            href="/admin/orders?status=paid"
            className={
              status === "paid"
                ? "rounded-full bg-foreground text-background px-4 py-1.5 text-sm"
                : "rounded-full border border-border px-4 py-1.5 text-sm"
            }
          >
            결제완료 {counts.paid}
          </Link>
          <Link
            href="/admin/orders?status=cancelled"
            className={
              status === "cancelled"
                ? "rounded-full bg-foreground text-background px-4 py-1.5 text-sm"
                : "rounded-full border border-border px-4 py-1.5 text-sm"
            }
          >
            취소 {counts.cancelled}
          </Link>
        </nav>
        <div className="rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>주문번호</TableHead>
                <TableHead>주문일시</TableHead>
                <TableHead>회원</TableHead>
                <TableHead>상품</TableHead>
                <TableHead>결제 금액</TableHead>
                <TableHead>상태</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((order) => (
                <TableRow key={order.id}>
                  <TableCell>{numbers.get(order.id)?.number ?? "—"}</TableCell>
                  <TableCell>{order.orderedAt}</TableCell>
                  <TableCell>{order.nickname}</TableCell>
                  <TableCell>
                    {order.first_item_name}
                    {order.item_count > 1
                      ? ` 외 ${order.item_count - 1}개`
                      : ""}
                  </TableCell>
                  <TableCell>{formatPrice(order.total_amount)}</TableCell>

                  <TableCell>
                    <Badge
                      variant={order.status === "paid" ? "default" : "outline"}
                    >
                      {order.status === "paid" ? "결제 완료" : "취소"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/admin/members/${order.user_id}/orders/${order.id}?from=orders`}
                      aria-label="주문 상세 보기"
                    >
                      <ChevronRight />
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            총 {total}건 · 최신 주문부터
          </p>
          <nav className="flex gap-2">
            {current > 1 && (
              <Link
                href={`/admin/orders?status=${status}&page=${current - 1}`}
                aria-label="이전 페이지"
                className="flex size-10 items-center justify-center rounded-full border border-border"
              >
                ‹
              </Link>
            )}
            {pageNumbers.map((number) => (
              <Link
                key={number}
                href={`/admin/orders?status=${status}&page=${number}`}
                className={
                  number === current
                    ? "flex size-10 items-center justify-center rounded-full bg-primary text-white"
                    : "flex size-10 items-center justify-center rounded-full border border-border"
                }
              >
                {number}
              </Link>
            ))}

            {current < totalPages && (
              <Link
                href={`/admin/orders?status=${status}&page=${current + 1}`}
                aria-label="다음 페이지"
                className="flex size-10 items-center justify-center rounded-full border border-border"
              >
                ›
              </Link>
            )}
          </nav>
        </div>
      </div>
    </>
  );
}
