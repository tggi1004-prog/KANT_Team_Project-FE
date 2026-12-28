import "server-only";
import { pool } from "@/lib/db";

export async function listAdminOrders(
  page: number,
  status: string,
  q: string,
  size: number,
  from: string,
  to: string,
) {
  const pattern = `%${q}%`;
  const count = await pool.query<{ total: number }>(
    `select count(*) as total
       from public.orders o
       join public.profiles pr on pr.id = o.user_id
      where ($1 = '' or o.status = $1)
        and pr.nickname ilike $2
        and ($3::date is null or o.created_at >= ($3::date)::timestamp at time zone 'Asia/Seoul')
        and ($4::date is null or o.created_at < ($4::date + 1)::timestamp at time zone 'Asia/Seoul')`,
    [status, pattern, from || null, to || null],
  );
  const total = count.rows[0].total;
  const totalPages = Math.max(1, Math.ceil(total / size));
  const current = Math.min(page, totalPages);
  const { rows } = await pool.query(
    `select o.id, o.user_id, o.status, o.total_amount, pr.nickname, 
    to_char(o.created_at at time zone 'Asia/Seoul', 'YYYY.MM.DD HH24:MI') as "orderedAt",
    (select count(*) from public.order_items oi where oi.order_id = o.id) as item_count, 
    (select oi.product_name from public.order_items oi where oi.order_id = o.id order by oi.id limit 1) as first_item_name 
    from public.orders o
    join public.profiles pr on pr.id = o.user_id
    where ($3 = '' or o.status = $3)and pr.nickname ilike $4
    and ($5::date is null or o.created_at >= ($5::date)::timestamp at time zone 'Asia/Seoul')
    and ($6::date is null or o.created_at < ($6::date + 1)::timestamp at time zone 'Asia/Seoul')
    order by o.created_at desc, o.id desc
    limit $1 offset $2`,
    [size, (current - 1) * size, status, pattern, from || null, to || null],
  );
  return { items: rows, total, totalPages, current };
}

export async function countAdminOrders() {
  const result = await pool.query(
    `select count(*) as total,
       count(*) filter (where status = 'paid') as paid,
       count(*) filter (where status = 'cancelled') as cancelled
  from public.orders`,
  );
  return result.rows[0];
}
