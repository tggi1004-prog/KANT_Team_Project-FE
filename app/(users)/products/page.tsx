// 꿀템 목록 화면 (/products?q=선반&category=storage&sort=price_asc&page=2)
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import SearchBox from "@/components/layout/SearchBox";
import ProductCard from "@/components/product/ProductCard";
import { productBrands, getProducts, PAGE_SIZE } from "@/lib/products";
import Planners from "./_components/Planners";
import FilterBar from "./_components/FilterBar";
import SortSelect from "./_components/SortSelect";
import CardActions from "./_components/CardActions";
import { getCurrentUser } from "@/lib/auth";
import { likedProductIds } from "@/lib/members";
import { autoCategory, parsePlanner } from "@/lib/planner";

import { listHref, productFilters } from "./filters";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function ProductsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  // cacheComponents가 켜져 있어 DB를 읽는 부분은 Suspense 안에 둡니다. (기다리는 동안 fallback 표시)
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-2 md:gap-3 px-4 py-5 sm:py-8">
      <Suspense
        fallback={
          <p role="status" className="py-12 text-center text-muted-foreground">
            상품을 불러오고 있어요…
          </p>
        }
      >
        <ProductList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ProductList({ searchParams }: { searchParams: SearchParams }) {
  await io();
  const params = await searchParams;

  const options = productFilters(params);
  const { q, category, sort, shelf, brand, minPrice, maxPrice } = options;
  const planner = parsePlanner(params.planner);
  const auto = autoCategory({ planner, category, auto: params.auto });
  const page = Number(params.page);
  let current =
    Number.isSafeInteger(page) && page >= 1 && page <= 1000000 ? page : 1;
  const base = { category, sort, planner, auto };
  const sales = { brand, minPrice, maxPrice };
  const filters = { ...base, ...sales, ...shelf };
  const [result, brands] = await Promise.all([
    getProducts({ ...options, page: current }),
    productBrands(),
  ]);
  const total = result.total;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const items =
    current > totalPages
      ? (await getProducts({ ...options, page: totalPages })).items
      : result.items;
  current = Math.min(current, totalPages);
  const user = await getCurrentUser();
  const likes =
    user && items.length
      ? await likedProductIds(
          user.id,
          items.map((p) => p.id),
        ).catch(() => null)
      : new Set<number>();

  const pagination = {
    current: Math.min(current, totalPages),
    totalPages,
    hrefOf: (p: number) => listHref({ q, ...filters, page: p }),
  };
  return (
    <>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="shrink-0 font-title text-2xl text-primary">꿀템 목록</h1>
        <div className="w-full sm:max-w-lg">
          <SearchBox
            defaultValue={q}
            baseHref={listHref(filters)}
            locationKey={listHref({
              q,
              ...filters,
              planner: undefined,
              auto: undefined,
              page: current,
            })}
          />
        </div>
      </div>

      <Planners
        filters={
          <FilterBar
            applied={options}
            brands={brands}
            planner={planner}
            auto={auto}
          />
        }
        mode={planner}
        auto={auto}
        shelf={shelf}
        source={listHref(
          { q, category, sort, ...sales },
          "/products/storage-options",
        )}
      />
      <div className="flex flex-wrap items-center justify-between gap-1">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {planner ? "전체 검색 결과" : "총"}{" "}
          <strong className="text-foreground">{total}</strong>개
          <span className="sr-only">
            {" "}
            · {current}/{totalPages}페이지
          </span>
        </p>
        {totalPages > 1 && <Pagination {...pagination} top />}
        <SortSelect value={sort} />
      </div>

      {items.length === 0 ? (
        <div className="py-12 text-center">
          <p>조건에 맞는 꿀템이 없어요.</p>
          <Link
            href={listHref({ planner, sort })}
            className="mt-2 inline-block underline"
          >
            전체 꿀템 보기
          </Link>
        </div>
      ) : (
        // 모바일 2열, 데스크톱 4열
        <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {items.map((item) => (
            <li key={item.id}>
              <ProductCard product={item}>
                <CardActions product={item} liked={likes?.has(item.id)} />
              </ProductCard>
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 && <Pagination {...pagination} />}
    </>
  );
}

function Pagination({
  current,
  totalPages,
  hrefOf,
  top = false,
}: {
  top?: boolean;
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
    "flex size-11 items-center justify-center rounded-full text-sm hover:bg-muted aria-[current=page]:bg-primary/10 aria-[current=page]:font-bold aria-[current=page]:text-primary";

  return (
    <nav
      aria-label={top ? "상단 페이지" : "하단 페이지"}
      className={
        top ? "flex gap-0" : "mt-5 sm:mt-8 flex flex-wrap justify-center gap-2"
      }
    >
      {current > 1 && (
        <Link
          prefetch={false}
          scroll={!top}
          href={hrefOf(current - 1)}
          aria-label="이전 페이지"
          className={style}
        >
          <ChevronLeft size={17} />
        </Link>
      )}
      {numbers.map((n) => (
        <Link
          prefetch={false}
          key={n}
          scroll={!top}
          href={hrefOf(n)}
          aria-current={n === current ? "page" : undefined}
          className={top && n !== current ? style + " max-sm:hidden" : style}
        >
          {n}
          {top && n === current && (
            <span className="sm:hidden">/{totalPages}</span>
          )}
        </Link>
      ))}
      {current < totalPages && (
        <Link
          prefetch={false}
          scroll={!top}
          href={hrefOf(current + 1)}
          aria-label="다음 페이지"
          className={style}
        >
          <ChevronRight size={17} />
        </Link>
      )}
    </nav>
  );
}
