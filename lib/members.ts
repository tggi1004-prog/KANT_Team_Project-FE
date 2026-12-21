import type { Member } from "@/types/member";
import { pool } from "./db";

export async function getMember(id: string): Promise<Member | undefined> {
  const result = await pool.query<Member>(
    "SELECT id, nickname, role, deleted_at, created_at FROM public.profiles WHERE id = $1",
    [id],
  );
  return result.rows[0];
}
