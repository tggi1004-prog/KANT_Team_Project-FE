import { getCurrentUser } from "@/lib/auth";
import { hasProductLike } from "@/lib/members";
import { countProductLikes } from "@/lib/likes";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";

// 지태근님의 상품 단건 조회 함수
import { getProductById } from "@/lib/products";

// 상품 상세 페이지 전용 컴포넌트
import ProductImage from "./_components/ProductImage";
import ProductInfo from "./_components/ProductInfo";
import ProductDetailTabs from "./_components/ProductDetailTabs";

// 동적 경로에서 전달받는 상품 ID 타입
type Props = {
  params: Promise<{ id: string }>;
};

// 상품 상세 페이지의 전체 레이아웃
export default function ProductPage({ params }: Props) {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto w-full max-w-6xl px-6 py-10">
        {/* 현재 페이지의 위치 및 이전 페이지 이동 경로 */}
        <nav
          aria-label="현재 위치"
          className="mb-8 flex items-center gap-3 text-sm text-muted-foreground"
        >
          <Link href="/" className="hover:underline">
            홈
          </Link>
          <span>/</span>
          <Link href="/products" className="hover:underline">
            상품 목록
          </Link>
          <span>/</span>
          <span className="font-semibold text-foreground">상품 상세</span>
        </nav>

        {/* DB에서 상품 정보를 조회하는 동안 로딩 문구 표시 */}
        <Suspense
          fallback={
            <p className="py-20 text-center">상품 정보를 불러오는 중입니다.</p>
          }
        >
          <ProductDetail params={params} />
        </Suspense>
      </div>
    </main>
  );
}

// 상품 ID를 이용하여 실제 상품 데이터를 조회하는 서버 컴포넌트
async function ProductDetail({ params }: Props) {
  // URL에서 상품 ID 추출
  const { id } = await params;

  // 양의 정수 형태의 상품 ID만 허용
  // 잘못된 주소로 접근하면 404 페이지 표시
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) {
    notFound();
  }

  // 상품 ID에 해당하는 상품 한 건 조회
  const product = await getProductById(id);

  // 존재하지 않거나 숨김 처리된 상품은 404 페이지로 이동
  if (!product) notFound();

  // 비회원도 상품을 볼 수 있으며 찜 여부는 로그인한 회원만 조회한다.
  const member = await getCurrentUser();
  const [liked, likeCount] = await Promise.all([
    member ? hasProductLike(member.id, product.id) : false,
    countProductLikes(product.id),
  ]);

  return (
    <div key={product.id}>
      {/* 상단 상품 이미지 및 구매 정보 영역 */}
      <section className="grid grid-cols-1 items-start gap-12 md:grid-cols-[3fr_2fr]">
        {/* 왼쪽 상품 대표 이미지 */}
        <ProductImage src={product.image_url} name={product.name} />

        {/* 오른쪽 상품 정보 및 수량 선택 */}
        <ProductInfo product={product} liked={liked} likeCount={likeCount} />
      </section>

      {/* 하단 상품 상세 정보 및 배송 안내 */}
      <section className="mt-14 border-t border-border pt-6">
        <ProductDetailTabs
          description={product.description}
          videos={product.recommend_videos}
        />
      </section>
    </div>
  );
}
