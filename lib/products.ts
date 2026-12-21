import "server-only";
import { pool } from "@/lib/db";
import type { ProductRow } from "@/types/db";

// getProductById : 숨김(hidden) 템은 null, 품절(stock=0)은 그대로 반환
export async function getProductById(id: string): Promise<ProductRow | null> {
  const { rows } = await pool.query<ProductRow>(
    `SELECT * FROM products WHERE id = $1 AND sale_status = 'on_sale'`,
    [id],
  );
  return rows[0] ?? null;
}
