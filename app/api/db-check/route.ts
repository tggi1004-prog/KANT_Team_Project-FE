import { connection } from "next/server";
import { pool } from "@/lib/db";

// GET /api/db-check — DB 연결 확인용 (select 1 + 상품 개수)
export async function GET() {
  // 빌드 시점이 아닌 실제 요청에서 DB를 조회합니다.
  await connection();

  try {
    const okResult = await pool.query<{ ok: number }>("select 1 as ok");
    // count(*)는 bigint지만 lib/db.ts의 타입 파서 덕분에 number로 옵니다.
    const countResult = await pool.query<{ product_count: number }>(
      "select count(*) as product_count from public.products",
    );

    const { ok } = okResult.rows[0];
    const { product_count } = countResult.rows[0];

    return Response.json({ ok: ok === 1, product_count });
  } catch (error) {
    console.error("DB 연결 확인 실패:", error);
    // 운영 환경에서는 오류 내용을 밖으로 보내지 않습니다.
    const message =
      process.env.NODE_ENV === "production" ? undefined : String(error);
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}
