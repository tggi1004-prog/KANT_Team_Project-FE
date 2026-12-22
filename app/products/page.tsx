// 꿀템 목록 화면 (/products?category=storage&sort=price_asc&page=2)
import { Suspense } from "react";
import Link from "next/link";
import SearchBox from "@/components/layout/SearchBox";
import ProductCard from "@/components/product/ProductCard";
import { getProducts, PAGE_SIZE } from "@/lib/products";
import type { ProductCategory } from "@/types/db";
import type { ProductSort } from "@/types/product";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// 주소(URL)에서 온 값은 문자열이라, DB 함수에 넘기기 전에 허용된 값인지 확인합니다.
const CATEGORIES: ProductCategory[] = [
  "storage",
  "kitchen",
  "bath-cleaning",
  "lighting",
  "furniture",
  "living",
];
const SORTS: ProductSort[] = ["latest", "price_asc", "price_desc", "popular"];

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default function ProductsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  // cacheComponents가 켜져 있어 DB를 읽는 부분은 Suspense 안에 둡니다. (기다리는 동안 fallback 표시)
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
      <h1 className="mb-4 font-title text-2xl text-primary">꿀템 목록</h1>
      <Suspense fallback={<p>불러오는 중…</p>}>
        <ProductList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ProductList({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;

  const categoryParam = first(params.category);
  const sortParam = first(params.sort);
  const category = CATEGORIES.find((c) => c === categoryParam);
  const sort = SORTS.find((s) => s === sortParam);
  // ?page=abc 처럼 숫자가 아니면 NaN이 되고, getProducts가 1페이지로 바꿔 줍니다.
  const page = Number(first(params.page) ?? 1);

  const keyword = first(params.q)?.trim().slice(0, 50) || undefined;

  const { items, total } = await getProducts({
    category,
    sort,
    page,
    q: keyword,
  });

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Number.isInteger(page) && page >= 1 ? page : 1;

  // 다른 조건(검색어·카테고리·정렬)은 유지하고 page만 바꾼 주소를 만듭니다.
  const pageHref = (p: number) => {
    const q = new URLSearchParams();
    if (keyword) q.set("q", keyword);
    if (category) q.set("category", category);
    if (sort) q.set("sort", sort);
    q.set("page", String(p));
    return `/products?${q.toString()}`;
  };

  const searchBox = (
    <div className="mb-4 max-w-md">
      <SearchBox defaultValue={keyword} />
    </div>
  );

  // 결과가 없어도 다시 검색할 수 있게 검색창은 남깁니다.
  if (items.length === 0) {
    return (
      <>
        {searchBox}
        <p>조건에 맞는 꿀템이 없어요.</p>
        <Link href="/products" className="mt-2 inline-block underline">
          전체 꿀템 보기
        </Link>
      </>
    );
  }

  return (
    <>
      {searchBox}
      <p className="mb-4 text-sm text-muted-foreground">
        총 {total}개 · {current}/{totalPages}페이지
      </p>
      {/* 모바일 2열, 데스크톱 4열 */}
      <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {items.map((item) => (
          <li key={item.id}>
            <ProductCard product={item} />
          </li>
        ))}
      </ul>
      <nav className="mt-8 flex justify-center gap-4">
        {current > 1 && <Link href={pageHref(current - 1)}>이전</Link>}
        {current < totalPages && <Link href={pageHref(current + 1)}>다음</Link>}
      </nav>
    </>
  );
}
