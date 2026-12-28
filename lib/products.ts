import "server-only"; // 서버 전용 (클라이언트 import 시 빌드 에러)
import { pool } from "@/lib/db";
import { usableSize } from "@/lib/dimensions";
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

function productQuery(options: GetProductsOptions) {
  // 잘못된 sort → 최신순
  const sortKey =
    options.sort && Object.hasOwn(Sorts, options.sort)
      ? options.sort
      : "latest";
  const orderBy = Sorts[sortKey];

  // WHERE 조각과 값을 나란히 쌓음 ($n은 values.length로 결정)
  const where: string[] = [`sale_status = 'on_sale'`]; // 숨김 제외 항상 적용
  const values: unknown[] = [];
  if (options.inStockOnly) where.push("stock > 0");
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
  if (options.brand?.length) {
    values.push(options.brand);
    where.push(`btrim(brand) = ANY($${values.length}::text[])`);
  }
  if (options.minPrice !== undefined) {
    values.push(options.minPrice);
    where.push(`price >= $${values.length}`);
  }
  if (options.maxPrice !== undefined) {
    values.push(options.maxPrice);
    where.push(`price <= $${values.length}`);
  }
  if (options.shelf) {
    const { width, depth, height } = usableSize(options.shelf);
    values.push(height, Math.min(width, depth), Math.max(width, depth));
    const n = values.length;
    where.push(
      "width_cm > 0 AND depth_cm > 0 AND height_cm > 0",
      `height_cm <= $${n - 2}`,
      `LEAST(width_cm, depth_cm) <= $${n - 1}`,
      `GREATEST(width_cm, depth_cm) <= $${n}`,
    );
  }
  return { whereSql: where.join(" AND "), orderBy, values };
}

export async function productBrands() {
  const { rows } = await pool.query<{ brand: string }>(
    "SELECT DISTINCT btrim(brand) AS brand FROM products WHERE sale_status='on_sale' AND btrim(brand) <> '' ORDER BY 1",
  );
  return rows.map((r) => r.brand);
}

export async function storageProducts(
  options: GetProductsOptions,
  ids?: number[],
  likedBy?: string,
) {
  const { whereSql, orderBy, values } = productQuery(options);
  if (likedBy) values.push(likedBy);
  const liked = likedBy
    ? ` AND EXISTS (SELECT 1 FROM public.likes WHERE user_id = $${values.length} AND product_id = products.id)`
    : "";
  if (ids) values.push(ids);
  const byId = ids ? ` AND id = ANY($${values.length}::bigint[])` : "";
  const { rows } = await pool.query<ProductCard>(
    `SELECT ${CARD_COLUMNS} FROM products
     WHERE ${whereSql} ${byId}${liked}
     ORDER BY ${orderBy}`,
    values,
  );
  return rows;
}

export async function getProducts(
  options: GetProductsOptions = {},
): Promise<{ items: ProductCard[]; total: number }> {
  const { whereSql, orderBy, values } = productQuery(options);
  const page =
    Number.isInteger(options.page) && options.page! >= 1 ? options.page! : 1;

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

export async function listLikedProducts(userId: string) {
  const { rows } = await pool.query<ProductCard>(
    `SELECT ${CARD_COLUMNS} FROM products
       JOIN public.likes ml ON ml.product_id = products.id AND ml.user_id = $1
      WHERE sale_status = 'on_sale'
      ORDER BY ml.created_at DESC, products.id DESC`,
    [userId],
  );
  return rows;
}
