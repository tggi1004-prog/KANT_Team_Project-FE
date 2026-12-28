import { listAdminOrders } from "@/lib/admin/orders";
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

export default async function AdminOrdersPage() {
  const { items, total } = await listAdminOrders(1);
  const numbers = await getOrderNumbers(items);
  return (
    <>
      <div className="flex flex-col gap-6 p-4 md:p-6">
        <h1 className="font-title text-2xl text-foreground">주문관리</h1>
        <p>총 {total}건</p>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>주문번호</TableHead>
              <TableHead>회원</TableHead>
              <TableHead>상품</TableHead>
              <TableHead>결제 금액</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((order) => (
              <TableRow key={order.id}>
                <TableCell>{numbers.get(order.id)?.number ?? "—"}</TableCell>
                <TableCell>{order.nickname}</TableCell>
                <TableCell>
                  {order.first_item_name}
                  {order.item_count > 1 ? ` 외 ${order.item_count - 1}개` : ""}
                </TableCell>
                <TableCell>{formatPrice(order.total_amount)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
