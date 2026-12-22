import "server-only";
import { pool } from "@/lib/db";

export type HomePackage = {
  id: string;
  name: string;
  budget: number | null; // 예산 없이 만든 패키지는 null
  total: number;
};

// 홈에 보여 줄 공개 패키지 (최신순 4개). total은 담긴 꿀템의 현재 가격 합계
export async function getHomePackages(): Promise<HomePackage[]> {
  const { rows } = await pool.query<HomePackage>(
    `SELECT p.id, p.name, p.budget, sum(pr.price * i.quantity) AS total
       FROM packages p
       JOIN package_items i ON i.package_id = p.id
       JOIN products pr ON pr.id = i.product_id
      WHERE p.is_public
      GROUP BY p.id
      ORDER BY p.created_at DESC
      LIMIT 4`,
  );
  return rows;
}
