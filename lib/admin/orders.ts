import "server-only";
import { ADMIN_PAGE_SIZE } from "@/lib/admin/products";
import { pool } from "@/lib/db";

export async function listAdminOrders(page: number) {
  const count = await pool.query<{ total: number }>(
    "select count(*) as total from public.orders ",
  );
  const total = count.rows[0].total;
  const totalPages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const { rows } = await pool.query(
    `select o.id, o.user_id, o.status, o.total_amount, pr.nickname, to_char(o.created_at at time zone 'Asia/Seoul', 'yyyy.MM.DD HH24:MI') as "orderedAt", o.created_at,
    (select count(*) from public.order_items oi where oi.order_id = o.id) as item_count, 
    (select oi.product_name from public.order_items oi where oi.order_id = o.id order by oi.id limit 1) as first_item_name from public.orders o
    join public.profiles pr on pr.id = o.user_id
    order by o.created_at desc, o.id desc
    limit $1 offset $2`,
    [ADMIN_PAGE_SIZE, (current - 1) * ADMIN_PAGE_SIZE],
  );
  return { items: rows, total, totalPages, current };
}
