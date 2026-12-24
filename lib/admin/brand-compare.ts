import "server-only";
import { pool } from "@/lib/db";
import { getPreviousPeriod, type DashboardRange } from "@/lib/admin/range";
import type { ProductCategory, ProductRow } from "@/types/db";

// 보완 필요 기준. 판매가 쌓이면 팀이 조정한다.
const LOW_RATING = 4.0; // 이 점수 미만이면 평점 낮음
const DROP_RATIO = 0.3; // 지난 기간보다 이만큼 이상 줄면 판매 감소
const DROP_MIN_SOLD = 5; // 지난 기간에 이만큼 이상 팔린 상품만 판매 감소를 본다

// 기간 조건은 lib/admin/range.ts의 설명과 같다. 결제 완료(paid) 주문만 판매로 센다.
const kstStart = (param: string) => `(${param}::date)::timestamp at time zone 'Asia/Seoul'`;
const kstEnd = (param: string) => `(${param}::date + 1)::timestamp at time zone 'Asia/Seoul'`;

export type BrandOption = { brand: string; productCount: number };

/** 고를 수 있는 브랜드. 고른 기간에 많이 팔린 순서다. */
export async function listBrandOptions(range: DashboardRange): Promise<BrandOption[]> {
  const { rows } = await pool.query<BrandOption>(
    `select p.brand,
            count(*) filter (where p.sale_status = 'on_sale') as "productCount"
       from public.products p
       left join (
         select oi.product_id, sum(oi.quantity) as sold
           from public.order_items oi
           join public.orders o on o.id = oi.order_id
          where o.status = 'paid'
            and o.created_at >= ${kstStart("$1")}
            and o.created_at <  ${kstEnd("$2")}
          group by oi.product_id
       ) s on s.product_id = p.id
      where p.brand <> ''
      group by p.brand
      order by coalesce(sum(s.sold), 0) desc, 2 desc, p.brand`,
    [range.from, range.to],
  );
  return rows;
}

type SalesRow = Pick<
  ProductRow,
  "id" | "name" | "category" | "price" | "stock" | "sale_status" | "rating"
> & {
  brand: string;
  hasImage: boolean;
  hasDescription: boolean;
  /** 기간이 시작된 뒤에 등록한 상품 */
  isNew: boolean;
  sold: number;
  previousSold: number;
  revenue: number;
};

export type ComparedProduct = SalesRow & { reasons: string[] };

export type BrandStat = {
  brand: string;
  sold: number;
  previousSold: number;
  revenue: number;
  rating: number | null;
  soldOut: number;
};

export type BrandComparison = {
  stats: BrandStat[];
  /** 고른 분류에 판매중인 상품이 있는지 */
  hasProducts: boolean;
  hasSales: boolean;
  /** 보완할 이유가 없고 팔린 상품, 많이 팔린 순서 */
  strong: ComparedProduct[];
  /** 보완할 이유가 있는 상품, 이유가 많은 순서 */
  weak: ComparedProduct[];
};

function findReasons(product: SalesRow): string[] {
  const { stock, sold, previousSold, rating } = product;
  const dropped =
    sold > 0 && previousSold >= DROP_MIN_SOLD && sold <= previousSold * (1 - DROP_RATIO);
  return [
    stock === 0 && "품절",
    sold === 0 && !product.isNew && "판매 없음",
    dropped && "판매 감소",
    rating !== null && rating < LOW_RATING && "평점 낮음",
    !product.hasImage && "사진 없음",
    !product.hasDescription && "설명 없음",
  ].filter((reason) => reason !== false);
}

function summarize(brand: string, products: SalesRow[]): BrandStat {
  const sum = (key: "sold" | "previousSold" | "revenue") =>
    products.reduce((total, product) => total + product[key], 0);
  // 판매 기록은 숨긴 상품도 포함하고, 평점과 품절은 판매중인 상품만 본다.
  const onSale = products.filter((product) => product.sale_status === "on_sale");
  const ratings = onSale.flatMap(({ rating }) => (rating === null ? [] : [rating]));
  return {
    brand,
    sold: sum("sold"),
    previousSold: sum("previousSold"),
    revenue: sum("revenue"),
    rating: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null,
    soldOut: onSale.filter((product) => product.stock === 0).length,
  };
}

export async function compareBrands(
  brands: string[],
  range: DashboardRange,
  category?: ProductCategory,
): Promise<BrandComparison> {
  // 지난 기간은 고른 기간 바로 앞에 붙어 있어 한 번에 읽고 $2(시작일)로 나눈다.
  const { rows } = await pool.query<SalesRow>(
    `select p.id, p.name, p.brand, p.category, p.price, p.stock, p.sale_status, p.rating,
            coalesce(p.image_url, '') <> '' as "hasImage",
            p.description <> '' as "hasDescription",
            p.created_at >= ${kstStart("$2")} as "isNew",
            coalesce(s.sold, 0) as "sold",
            coalesce(s.previous_sold, 0) as "previousSold",
            coalesce(s.revenue, 0) as "revenue"
       from public.products p
       left join (
         select oi.product_id,
                sum(oi.quantity) filter (where o.created_at >= ${kstStart("$2")}) as sold,
                sum(oi.quantity) filter (where o.created_at < ${kstStart("$2")}) as previous_sold,
                sum(oi.unit_price::bigint * oi.quantity)
                  filter (where o.created_at >= ${kstStart("$2")}) as revenue
           from public.order_items oi
           join public.orders o on o.id = oi.order_id
          where o.status = 'paid'
            and o.created_at >= ${kstStart("$4")}
            and o.created_at <  ${kstEnd("$3")}
          group by oi.product_id
       ) s on s.product_id = p.id
      where p.brand = any($1::text[])
      order by p.id`,
    [brands, range.from, range.to, getPreviousPeriod(range).from],
  );

  const products = rows
    .filter((row) => row.sale_status === "on_sale" && (!category || row.category === category))
    .map((row): ComparedProduct => ({ ...row, reasons: findReasons(row) }));

  return {
    stats: brands.map((brand) =>
      summarize(
        brand,
        rows.filter((row) => row.brand === brand),
      ),
    ),
    hasProducts: products.length > 0,
    hasSales: products.some((product) => product.sold > 0),
    strong: products
      .filter((product) => product.reasons.length === 0 && product.sold > 0)
      .sort((a, b) => b.sold - a.sold),
    weak: products
      .filter((product) => product.reasons.length > 0)
      .sort((a, b) => b.reasons.length - a.reasons.length || b.previousSold - a.previousSold),
  };
}
