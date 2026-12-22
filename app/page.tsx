import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import ProductCard from "@/components/product/ProductCard";
import { getProducts } from "@/lib/products";
import type { ProductSort } from "@/types/product";

const HOME_COUNT = 4;

const SECTIONS: { title: string; sort: ProductSort }[] = [
  { title: "추천 꿀템", sort: "popular" },
  { title: "신규 꿀템", sort: "latest" },
];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
      {/* 화면에는 보이지 않지만, 화면 읽기 프로그램과 검색 엔진이 읽는 제목 */}
      <h1 className="sr-only">방한칸 — 내 방 한 칸, 치수부터 예산까지</h1>
      <section className="relative h-72 overflow-hidden rounded-xl bg-muted sm:h-96">
        <Image
          src="/images/hero/home.webp"
          alt="방한칸 메인 이미지"
          fill
          preload
          sizes="(min-width: 1152px) 1152px, 100vw"
          className="object-cover"
        />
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
  );
}

async function ProductRow({ sort }: { sort: ProductSort }) {
  // 빌드할 때가 아니라 접속할 때마다 DB를 읽어, 바뀐 꿀템이 바로 보이게 합니다.
  await connection();
  const { items } = await getProducts({ sort });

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
