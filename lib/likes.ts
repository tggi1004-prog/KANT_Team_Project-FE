import "server-only";
import { pool } from "@/lib/db";

export async function countProductLikes(productId: number) {
  const { rows } = await pool.query<{ count: number }>(
    "SELECT count(*)::int AS count FROM public.likes WHERE product_id = $1",
    [productId],
  );
  return rows[0].count;
}
