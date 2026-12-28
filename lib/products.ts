import "server-only"; // 서버 전용 (클라이언트 import 시 빌드 에러)
import { pool } from "@/lib/db";
import { productLikeCount, RECOMMEND_ORDER } from "@/lib/product-score";
import type { ProductRow } from "@/types/db";
import type {
  GetProductsOptions,
  ProductCard,
  ProductSort,
} from "@/types/product";

export const PAGE_SIZE = 12; // 페이지당 상품 수

// 정렬 화이트리스트 (ORDER BY는 바인딩 불가 → 입력값을 이어 붙이지 않고 여기서 찾기만)
// 끝의 id: 동점 시 순서 고정
const Sorts: Record<ProductSort, string> = {
  latest: "created_at DESC, id DESC",
  price_asc: "price ASC, id ASC",
  price_desc: "price DESC, id DESC",
  popular: RECOMMEND_ORDER,
};

// 목록 카드용 컬럼만 조회
const CARD_COLUMNS = `id, store, brand, name, category, price, stock, width_cm, depth_cm, height_cm, rating, review_count, tags, image_url, ${productLikeCount("products")} AS like_count`;

// 상품 1개 조회 (숨김은 null)
// 주의: id가 숫자 형태가 아니면 DB 에러 → 호출 전에 검증
export async function getProductById(id: string): Promise<ProductRow | null> {
  const { rows } = await pool.query<ProductRow>(
    `SELECT * FROM products WHERE id = $1 AND sale_status = 'on_sale'`, // $1 바인딩: SQL 인젝션 방지
    [id],
  );
  return rows[0] ?? null;
}

// 상품 목록 조회: 현재 페이지 items + 전체 개수 total
export async function getProducts(
  options: GetProductsOptions = {},
): Promise<{ items: ProductCard[]; total: number }> {
  // 잘못된 sort → 최신순
  const sortKey =
    options.sort && Object.hasOwn(Sorts, options.sort)
      ? options.sort
      : "latest";
  const orderBy = Sorts[sortKey];

  // 잘못된 page → 1
  const page =
    Number.isInteger(options.page) && options.page! >= 1 ? options.page! : 1;

  // WHERE 조각과 값을 나란히 쌓음 ($n은 values.length로 결정)
  const where: string[] = [`sale_status = 'on_sale'`]; // 숨김 제외 항상 적용
  const values: unknown[] = [];
  if (options.category) {
    values.push(options.category);
    where.push(`category = $${values.length}`);
  }
  const keyword = options.q?.trim().slice(0, 50);
  if (keyword) {
    // %, _ 는 "아무 글자"라는 뜻이라, 글자 그대로 찾도록 앞에 \ 를 붙임
    values.push(`%${keyword.replace(/[\\%_]/g, "\\$&")}%`);
    const n = values.length;
    where.push(`(name ILIKE $${n} OR array_to_string(tags, ' ') ILIKE $${n})`);
  }
  const whereSql = where.join(" AND ");

  const listValues = [...values, PAGE_SIZE, (page - 1) * PAGE_SIZE];

  // 목록·개수 쿼리 동시 실행
  const [list, count] = await Promise.all([
    pool.query<ProductCard>(
      `SELECT ${CARD_COLUMNS} FROM products
        WHERE ${whereSql}
        ORDER BY ${orderBy}
        LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      listValues,
    ),
    pool.query<{ count: number }>(
      `SELECT count(*) AS count FROM products WHERE ${whereSql}`,
      values,
    ),
  ]);

  // count는 lib/db.ts 타입 파서가 숫자로 변환
  return { items: list.rows, total: count.rows[0].count };
}
