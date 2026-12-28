import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { Heart } from "lucide-react";
import ProductCard from "@/components/product/ProductCard";
import CardActions from "@/app/(users)/products/_components/CardActions";
import { BoxCard } from "@/app/(users)/packages/_box/ListView";
import { requireMyPageAccount } from "@/app/(users)/mypage/requireMember";
import { listLikedPackages } from "@/lib/package-queries";
import { listLikedProducts } from "@/lib/products";

export default function MyLikesPage() {
  return (
    <>
      <h1 className="font-title text-2xl">찜 목록</h1>
      <Suspense fallback={<p className="mt-6" role="status">찜 목록을 불러오는 중…</p>}>
        <LikeList />
      </Suspense>
    </>
  );
}

async function LikeList() {
  await io();
  const { member } = await requireMyPageAccount();
  const viewer = { id: member.id, isAdmin: false };
  const [products, packages] = await Promise.all([
    listLikedProducts(member.id),
    listLikedPackages(member.id),
  ]);

  if (products.length === 0 && packages.length === 0) {
    return (
      <div className="mt-6 rounded-xl border border-border bg-card py-16 text-center text-sm">
        <Heart className="mx-auto mb-3 text-muted-foreground" aria-hidden />
        <p>아직 찜한 상품이나 패키지가 없어요.</p>
        <Link href="/products" className="mt-4 inline-block text-primary underline">
          상품 둘러보기
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-12">
      {products.length > 0 && (
        <section aria-labelledby="liked-products" className="space-y-4">
          <h2 id="liked-products" className="font-bold">
            상품 <span className="text-muted-foreground tabular-nums">{products.length}</span>
          </h2>
          <ul className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            {products.map((product) => (
              <li key={product.id}>
                <ProductCard product={product}>
                  <CardActions product={product} liked />
                </ProductCard>
              </li>
            ))}
          </ul>
        </section>
      )}
      {packages.length > 0 && (
        <section aria-labelledby="liked-packages" className="space-y-4">
          <h2 id="liked-packages" className="font-bold">
            패키지 <span className="text-muted-foreground tabular-nums">{packages.length}</span>
          </h2>
          <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2">
            {packages.map((pkg) => (
              <BoxCard key={pkg.id} pkg={pkg} viewer={viewer} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
