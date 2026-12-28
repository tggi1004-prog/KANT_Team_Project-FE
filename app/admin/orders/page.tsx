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
  const q = (first(params.q) ?? "").trim();
  const requestedSize = Number(first(params.size));
  const size =
    requestedSize === 10 || requestedSize === 20 || requestedSize === 50
      ? requestedSize
      : 20;
  const requestedFrom = first(params.from) ?? "";
  const from =
    /^\d{4}-\d{2}-\d{2}$/.test(requestedFrom) &&
    !Number.isNaN(Date.parse(requestedFrom))
      ? requestedFrom
      : "";
  const requestedTo = first(params.to) ?? "";
  const to =
    /^\d{4}-\d{2}-\d{2}$/.test(requestedTo) &&
    !Number.isNaN(Date.parse(requestedTo))
      ? requestedTo
      : "";
  const requested = Number(first(params.page));
  const page =
    Number.isSafeInteger(requested) && requested >= 1 ? requested : 1;
  const { items, total, totalPages, current } = await listAdminOrders(
    page,
    status,
    q,
    size,
    from,
    to,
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
        <h1 className="font-title text-2xl text-foreground">주문 관리</h1>
        <nav className="flex gap-2">
          <Link
            href={`/admin/orders?q=${q}&size=${size}&from=${from}&to=${to}`}
            className={
              status === ""
                ? "rounded-full bg-foreground text-background px-4 py-1.5 text-sm"
                : "rounded-full border border-border px-4 py-1.5 text-sm"
            }
          >
            전체 {counts.total}
          </Link>
          <Link
            href={`/admin/orders?status=paid&q=${q}&size=${size}&from=${from}&to=${to}`}
            className={
              status === "paid"
                ? "rounded-full bg-foreground text-background px-4 py-1.5 text-sm"
                : "rounded-full border border-border px-4 py-1.5 text-sm"
            }
          >
            결제완료 {counts.paid}
          </Link>
          <Link
            href={`/admin/orders?status=cancelled&q=${q}&size=${size}&from=${from}&to=${to}`}
            className={
              status === "cancelled"
                ? "rounded-full bg-foreground text-background px-4 py-1.5 text-sm"
                : "rounded-full border border-border px-4 py-1.5 text-sm"
            }
          >
            취소 {counts.cancelled}
          </Link>
        </nav>
        <form action="/admin/orders" className="flex gap-2">
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="회원 이름으로 검색"
            className="h-10 flex-1 rounded-lg border bg-white px-3 text-sm"
          />
          <input
            type="date"
            name="from"
            defaultValue={from}
            className="h-10 rounded-lg border bg-white px-3 text-sm"
          />
          <span className="self-center">~</span>
          <input
            type="date"
            name="to"
            defaultValue={to}
            className="h-10 rounded-lg border bg-white px-3 text-sm"
          />
          <input type="hidden" name="status" value={status} />
          <input type="hidden" name="size" value={size} />
          <button
            type="submit"
            className="h-10 rounded-lg border border-border px-4"
          >
            검색
          </button>
        </form>
        <div className="rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow className="font-bold">
                <TableHead>주문번호</TableHead>
                <TableHead>주문일시</TableHead>
                <TableHead>회원</TableHead>
                <TableHead>상품</TableHead>
                <TableHead>결제 금액</TableHead>
                <TableHead>상태</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="bg-white">
              {items.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="py-10 text-center text-muted-foreground"
                  >
                    조건에 맞는 주문이 없어요
                  </TableCell>
                </TableRow>
              ) : (
                items.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>
                      {numbers.get(order.id)?.number ?? "—"}
                    </TableCell>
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
                        variant={
                          order.status === "paid" ? "default" : "outline"
                        }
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
                ))
              )}
            </TableBody>
          </Table>
        </div>
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            총 {total}건 · 최신 주문부터
          </p>
          <nav className="flex gap-2 text-sm">
            <Link
              href={`/admin/orders?status=${status}&q=${q}&size=10&from=${from}&to=${to}`}
              className={
                size === 10
                  ? "font-bold text-foreground"
                  : "text-muted-foreground"
              }
            >
              10개
            </Link>
            <Link
              href={`/admin/orders?status=${status}&q=${q}&size=20&from=${from}&to=${to}`}
              className={
                size === 20
                  ? "font-bold text-foreground"
                  : "text-muted-foreground"
              }
            >
              20개
            </Link>
            <Link
              href={`/admin/orders?status=${status}&q=${q}&size=50&from=${from}&to=${to}`}
              className={
                size === 50
                  ? "font-bold text-foreground"
                  : "text-muted-foreground"
              }
            >
              50개
            </Link>
          </nav>
          <nav className="flex gap-2">
            {current > 1 && (
              <Link
                href={`/admin/orders?status=${status}&q=${q}&size=${size}&page=${current - 1}&from=${from}&to=${to}`}
                aria-label="이전 페이지"
                className="flex size-10 items-center justify-center rounded-full border border-border"
              >
                ‹
              </Link>
            )}
            {pageNumbers.map((number) => (
              <Link
                key={number}
                href={`/admin/orders?status=${status}&q=${q}&size=${size}&page=${number}&from=${from}&to=${to}`}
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
                href={`/admin/orders?status=${status}&q=${q}&size=${size}&page=${current + 1}&from=${from}&to=${to}`}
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
