import { pool } from "./db";
export async function createOrder(
  userId: string,
  items: string,
  recipientName: string,
  phone: string,
  address: string,
  requestId: string,
  expectedTotal: number,
) {
  const result = await pool.query(
    "SELECT public.create_order($1, $2, $3, $4, $5, $6, null, $7) AS id",
    [userId, items, recipientName, phone, address, requestId, expectedTotal],
  );
  return result.rows[0].id;
}
