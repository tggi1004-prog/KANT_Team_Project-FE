import { BoxCard } from "@/app/(users)/packages/_box/ListView";
import { listHomePackages } from "@/lib/package-queries";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
<<<<<<< HEAD
import BenefitSheet from "@/components/benefit/BenefitSheet";
=======
import { BudgetBar } from "@/components/cart/BudgetBar";
>>>>>>> d0cdc6514bc90a053b380c47cdacb4b103cfb8fa
import HeroSlider from "@/components/layout/HeroSlider";
import SearchBox from "@/components/layout/SearchBox";
import ProductCard from "@/components/product/ProductCard";
import { getProducts } from "@/lib/products";
import type { ProductSort } from "@/types/product";

const HOME_COUNT = 4;

const SECTIONS: { title: string; sort: ProductSort }[] = [
  { title: "추천 꿀템", sort: "popular" },
];

export default function Home() {
  return (
<<<<<<< HEAD
    <>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {/* 화면에는 보이지 않지만, 화면 읽기 프로그램과 검색 엔진이 읽는 제목 */}
        <h1 className="sr-only">방한칸 — 내 방 한 칸, 치수부터 예산까지</h1>
        <div className="mx-auto mb-6 max-w-xl">
          <SearchBox />
=======
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
      {/* 화면에는 보이지 않지만, 화면 읽기 프로그램과 검색 엔진이 읽는 제목 */}
      <h1 className="sr-only">방한칸 — 내 방 한 칸, 치수부터 예산까지</h1>
      <div className="mx-auto mb-6 max-w-xl">
        <SearchBox />
      </div>
      <HeroSlider />
      <BudgetBar className="mt-6" />

      <section className="mt-10">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="font-title text-2xl text-primary">꿀템 패키지</h2>
          <Link
            href="/packages"
            className="text-sm text-muted-foreground hover:underline"
          >
            더보기 ›
          </Link>
>>>>>>> d0cdc6514bc90a053b380c47cdacb4b103cfb8fa
        </div>
        <HeroSlider />

        <section className="mt-10">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="font-title text-2xl text-primary">꿀템 패키지</h2>
            <Link
              href="/packages"
              className="text-sm text-muted-foreground hover:underline"
            >
              더보기 ›
            </Link>
          </div>
          <Suspense fallback={<p>불러오는 중…</p>}>
            <PackageRow />
          </Suspense>
        </section>

        {SECTIONS.map(({ title, sort }) => (
          <section key={sort} className="mt-10">
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="font-title text-2xl text-primary">{title}</h2>
              <Link
                href={`/products?sort=${sort}`}
                className="text-sm text-muted-foreground hover:underline"
              >
                더보기 ›
              </Link>
            </div>
            <Suspense fallback={<p>불러오는 중…</p>}>
              <ProductRow sort={sort} />
            </Suspense>
          </section>
        ))}
      </main>
      <BenefitSheet />
    </>
  );
}

async function PackageRow() {
  await connection();
  const packages = await listHomePackages();

  if (packages.length === 0) {
    return (
      <p className="text-muted-foreground">아직 공개된 패키지가 없어요.</p>
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-8 lg:grid-cols-4 lg:gap-x-4">
      {packages.map((pkg) => (
        <BoxCard key={pkg.id} pkg={pkg} compact />
      ))}
    </ul>
  );
}

async function ProductRow({ sort }: { sort: ProductSort }) {
  // 빌드할 때가 아니라 접속할 때마다 DB를 읽어, 바뀐 꿀템이 바로 보이게 합니다.
  await connection();
  const { items } = await getProducts({ sort, inStockOnly: true });

  return (
    <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.slice(0, HOME_COUNT).map((item) => (
        <li key={item.id}>
          <ProductCard product={item} />
        </li>
      ))}
    </ul>
  );
}
