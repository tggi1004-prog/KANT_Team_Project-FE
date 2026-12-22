// 꿀템 목록 화면 (/products?q=선반&category=storage&sort=price_asc&page=2)
import { Suspense } from "react";
import Link from "next/link";
import SearchBox from "@/components/layout/SearchBox";
import ProductCard from "@/components/product/ProductCard";
import { getProducts, PAGE_SIZE } from "@/lib/products";
import type { ProductCategory } from "@/types/db";
import type { ProductSort } from "@/types/product";
import AddToCartButton from "@/components/cart/AddToCartButton";
import SortSelect from "./_components/SortSelect";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// 주소(URL)에서 온 값은 문자열이라, DB 함수에 넘기기 전에 허용된 값인지 확인합니다.
const CATEGORIES: { value: ProductCategory; label: string }[] = [
  { value: "storage", label: "수납" },
  { value: "kitchen", label: "주방" },
  { value: "lighting", label: "조명" },
  { value: "furniture", label: "가구" },
  { value: "bath-cleaning", label: "욕실·청소" },
  { value: "living", label: "생활" },
];
const SORTS: ProductSort[] = ["latest", "price_asc", "price_desc", "popular"];

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

// 값이 있는 조건만 담아 목록 주소를 만듭니다. page를 빼면 1페이지예요.
function listHref(conditions: {
  q?: string;
  category?: ProductCategory;
  sort?: ProductSort;
  page?: number;
}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(conditions)) {
    if (value) query.set(key, String(value));
  }
  const text = query.toString();
  return text ? `/products?${text}` : "/products";
}

export default function ProductsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  // cacheComponents가 켜져 있어 DB를 읽는 부분은 Suspense 안에 둡니다. (기다리는 동안 fallback 표시)
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
      <Suspense fallback={<p>불러오는 중…</p>}>
        <ProductList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ProductList({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;

  const q = first(params.q)?.trim().slice(0, 50) || undefined;
  const category = CATEGORIES.find(
    (c) => c.value === first(params.category),
  )?.value;
  const sort = SORTS.find((s) => s === first(params.sort));
  // ?page=abc 처럼 숫자가 아니면 1페이지
  const page = Number(first(params.page) ?? 1);
  const current = Number.isInteger(page) && page >= 1 ? page : 1;

  const { items, total } = await getProducts({
    q,
    category,
    sort,
    page: current,
  });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // 정렬을 바꾸면 1페이지부터 (page를 넣지 않음)
  const sortHrefs = Object.fromEntries(
    SORTS.map((s) => [s, listHref({ q, category, sort: s })]),
  ) as Record<ProductSort, string>;

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="shrink-0 font-title text-2xl text-primary">꿀템 목록</h1>
        <div className="w-full sm:max-w-md">
          <SearchBox defaultValue={q} />
        </div>
      </div>

      {/* 카테고리를 바꾸면 1페이지부터. 검색어와 정렬은 유지 */}
      <nav aria-label="카테고리" className="mb-6 flex flex-wrap gap-2">
        {[{ value: undefined, label: "전체" }, ...CATEGORIES].map((c) => (
          <Link
            key={c.label}
            href={listHref({ q, category: c.value, sort })}
            aria-current={c.value === category ? "page" : undefined}
            className="rounded-lg border border-border bg-card px-5 py-2 text-sm transition-colors hover:bg-muted aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:font-bold aria-[current=page]:text-primary-foreground"
          >
            {c.label}
          </Link>
        ))}
      </nav>

      <div className="mb-4 flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          총 {total}개 · {Math.min(current, totalPages)}/{totalPages}페이지
        </p>
        <SortSelect value={sort ?? "latest"} hrefs={sortHrefs} />
      </div>

      {items.length === 0 ? (
        <div className="py-12 text-center">
          <p>조건에 맞는 꿀템이 없어요.</p>
          <Link href="/products" className="mt-2 inline-block underline">
            전체 꿀템 보기
          </Link>
        </div>
      ) : (
        // 모바일 2열, 데스크톱 4열
        <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {items.map((item) => (
            <li key={item.id}>
              <ProductCard product={item} />
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 && (
        <Pagination
          current={Math.min(current, totalPages)}
          totalPages={totalPages}
          hrefOf={(p) => listHref({ q, category, sort, page: p })}
        />
      )}
    </>
  );
}

function Pagination({
  current,
  totalPages,
  hrefOf,
}: {
  current: number;
  totalPages: number;
  hrefOf: (page: number) => string;
}) {
  // 현재 페이지 주변으로 최대 5개의 번호를 보여 줍니다.
  const start = Math.max(1, Math.min(current - 2, totalPages - 4));
  const numbers = Array.from(
    { length: Math.min(5, totalPages) },
    (_, i) => start + i,
  );
  const style =
    "flex h-10 min-w-10 items-center justify-center rounded-lg border border-border bg-card px-3 text-sm hover:bg-muted aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:font-bold aria-[current=page]:text-primary-foreground";

  return (
    <nav aria-label="페이지" className="mt-8 flex justify-center gap-2">
      {current > 1 && (
        <Link href={hrefOf(current - 1)} aria-label="이전 페이지" className={style}>
          ‹
        </Link>
      )}
      {numbers.map((n) => (
        <Link
          key={n}
          href={hrefOf(n)}
          aria-current={n === current ? "page" : undefined}
          className={style}
        >
          {n}
        </Link>
      ))}
      {current < totalPages && (
        <Link href={hrefOf(current + 1)} aria-label="다음 페이지" className={style}>
          ›
        </Link>
      )}
    </nav>
  );
}
