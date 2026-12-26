import "server-only";
import { DatabaseError } from "pg";
import { pool } from "@/lib/db";
import { readSourceUrl, type ProductInput, type SourceInfo } from "@/lib/admin/product-input";
import type { ProductRow, SaleStatus } from "@/types/db";

// 관리자용 상품 조회·저장. 고객용 lib/products.ts와 달리 숨김 상품도 다룬다.
// 권한은 화면은 proxy.ts, 서버 액션은 requireAdmin()이 확인한다.

export const ADMIN_PAGE_SIZE = 20;

const PACKAGE_COUNT = `(select count(*) from public.package_items pi where pi.product_id = p.id) as "packageCount"`;

// ---- 조회 ----

export type AdminProduct = Pick<
  ProductRow,
  "id" | "store" | "name" | "price" | "stock" | "sale_status"
> & { packageCount: number };

/** 상품 목록(숨김 포함, 최신순). 마지막 페이지를 넘으면 마지막 페이지를 돌려준다. */
export async function listAdminProducts({ q, page }: { q?: string; page: number }) {
  // %, _ 는 "아무 글자"라는 뜻이라 글자 그대로 찾도록 앞에 \ 를 붙인다.
  const pattern = `%${(q ?? "").replace(/[\\%_]/g, "\\$&")}%`;
  const count = await pool.query<{ total: number }>(
    "select count(*) as total from public.products where name ilike $1",
    [pattern],
  );
  const total = count.rows[0].total;
  const totalPages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE));
  const current = Math.min(page, totalPages);

  const { rows } = await pool.query<AdminProduct>(
    `select p.id, p.store, p.name, p.price, p.stock, p.sale_status, ${PACKAGE_COUNT}
       from public.products p
      where p.name ilike $1
      order by p.created_at desc, p.id desc
      limit $2 offset $3`,
    [pattern, ADMIN_PAGE_SIZE, (current - 1) * ADMIN_PAGE_SIZE],
  );
  return { items: rows, total, totalPages, current };
}

export type EditableProduct = ProductRow & { packageCount: number };

/** 수정 화면용 상품 하나(숨김 포함) */
export async function getAdminProduct(id: number): Promise<EditableProduct | null> {
  const { rows } = await pool.query<EditableProduct>(
    `select p.*, ${PACKAGE_COUNT} from public.products p where p.id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

/** 이미 쓰고 있는 브랜드 이름 */
export async function listBrandNames(): Promise<string[]> {
  const { rows } = await pool.query<{ brand: string }>(
    "select distinct brand from public.products where brand <> '' order by brand",
  );
  return rows.map((row) => row.brand);
}

export function sourceKey({ store, code }: SourceInfo) {
  return `${store}:${code}`;
}

/**
 * 이미 등록된 상품의 키 모음. 저장된 코드와 링크 속 번호를 모두 넣는다.
 * 기존 상품 중에는 모델명이나 바코드가 코드인 것이 있어 코드만으로는 중복을 못 찾는다.
 */
export async function findRegisteredKeys(sources: SourceInfo[]): Promise<Set<string>> {
  const { rows } = await pool.query<Pick<ProductRow, "store" | "product_code" | "source_url">>(
    "select store, product_code, source_url from public.products where store = any($1::text[])",
    [[...new Set(sources.map((source) => source.store))]],
  );
  const keys = new Set<string>();
  for (const row of rows) {
    keys.add(sourceKey({ store: row.store, code: row.product_code }));
    const source = readSourceUrl(row.source_url);
    if (source) keys.add(sourceKey(source));
  }
  return keys;
}

// ---- 저장 ----

/**
 * 상품을 저장하고 실제로 저장된 개수를 돌려준다(이미 있는 코드는 건너뜀).
 * JSON 하나로 넘겨 SQL 한 번에 저장하므로 개수와 상관없이 전부 저장되거나 전부 취소된다.
 */
export async function insertProducts(inputs: ProductInput[], status: SaleStatus): Promise<number> {
  const result = await pool.query(
    `insert into public.products
            (store, product_code, brand, name, description, category, price, stock,
             sale_status, width_cm, depth_cm, height_cm, image_url, source_url)
     select r.store, r.code, r.brand, r.name, r.description, r.category, r.price, r.stock,
            $2, r.width_cm, r.depth_cm, r.height_cm, r.image_url, r.source_url
       from jsonb_to_recordset($1::jsonb) as r(
              store text, code text, brand text, name text, description text, category text,
              price int, stock int, width_cm numeric, depth_cm numeric, height_cm numeric,
              image_url text, source_url text)
     on conflict (store, product_code) do nothing`,
    [JSON.stringify(inputs), status],
  );
  return result.rowCount ?? 0;
}

/** 입력 화면에 있는 칸만 고친다. 평점·태그·영상 같은 나머지 칸은 건드리지 않는다. */
export async function updateProduct(
  id: number,
  input: ProductInput,
  status: SaleStatus,
  stockChanged = true,
) {
  const result = await pool.query(
    `update public.products
        set name = $2, source_url = $3, brand = $4, category = $5, price = $6,
            stock = case when $14 then $7 else stock end,
            width_cm = $8, depth_cm = $9, height_cm = $10, image_url = $11, description = $12,
            sale_status = $13
      where id = $1`,
    [
      id,
      input.name,
      input.source_url,
      input.brand,
      input.category,
      input.price,
      input.stock,
      input.width_cm,
      input.depth_cm,
      input.height_cm,
      input.image_url,
      input.description,
      status,
      stockChanged,
    ],
  );
  return result.rowCount === 1;
}

export async function setSaleStatus(id: number, status: SaleStatus) {
  const result = await pool.query("update public.products set sale_status = $2 where id = $1", [
    id,
    status,
  ]);
  return result.rowCount === 1;
}

export type DeleteResult = "deleted" | "not_found" | "in_package" | "in_use";

/** 패키지에 담긴 상품은 DB가 삭제를 막는다. 확인과 삭제 사이에 담겨도 안전하도록 DB 오류로 판단한다. */
export async function deleteProduct(id: number): Promise<DeleteResult> {
  try {
    const result = await pool.query("delete from public.products where id = $1", [id]);
    return result.rowCount === 1 ? "deleted" : "not_found";
  } catch (error) {
    // 23503·23001: 다른 테이블이 이 상품을 쓰고 있음(DB 버전에 따라 번호가 다름)
    if (error instanceof DatabaseError && (error.code === "23503" || error.code === "23001")) {
      return error.table === "package_items" ? "in_package" : "in_use";
    }
    throw error;
  }
}
