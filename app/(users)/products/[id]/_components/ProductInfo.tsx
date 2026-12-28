// DB에 정의된 상품 데이터 타입
import type { ProductRow } from "@/types/db";
import { formatNumber } from "@/lib/format";

// 상품 수량 선택 컴포넌트
import QuantitySelector from "./QuantitySelector";

// DB 판매처 코드를 화면에 표시할 한글 이름으로 변환
const stores: Record<ProductRow["store"], string> = {
  daiso: "다이소",
  ikea: "이케아",
  kurly: "컬리",
  ohouse: "오늘의집",
  netpx: "넷피엑스",
  muji: "무인양품",
  coupang: "쿠팡",
};

// 상품 정보 컴포넌트에서 전달받는 데이터 타입
type Props = {
  product: ProductRow;
  liked: boolean;
  likeCount: number;
};

export default function ProductInfo({ product, liked, likeCount }: Props) {
  // 판매 상태가 판매 중이고 재고가 1개 이상이면 구매 가능
  const available = product.sale_status === "on_sale" && product.stock > 0;

  // 상품 치수 정보를 배열로 구성하여 반복 출력
  const dimensions = [
    { label: "가로", value: product.width_cm },
    { label: "세로", value: product.depth_cm },
    { label: "높이", value: product.height_cm },
  ];

  return (
    <article className="flex min-w-0 flex-col gap-6">
      {/* 판매처 및 판매 상태 */}
      <div className="flex items-center justify-between">
        {/* 브랜드가 없는 경우 판매처 이름 표시 */}
        <span className="rounded-md bg-muted px-3 py-1 text-sm font-semibold text-primary">
          {product.brand || stores[product.store]}
        </span>

        {/* 판매 가능 여부에 따라 글씨 색상 변경 */}
        <span className={available ? "text-sm font-semibold text-primary" : "text-sm font-semibold text-destructive"}>
          {available ? "판매 중" : "품절"}
        </span>
      </div>

      <div className="space-y-2">
        {/* 치수와 구성 수량을 포함한 원래 상품명을 그대로 보여 준다. */}
        <h1 className="font-title text-3xl font-bold leading-snug break-keep">
          {product.name}
        </h1>

        {/* 별점과 리뷰 수는 각각 없을 수 있어 값이 있을 때만 숫자 형식을 적용한다. */}
        <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
          {product.rating !== null && (
            <span className="font-semibold text-foreground">
              <span aria-hidden="true">★ </span>
              <span className="sr-only">별점 </span>
              {product.rating.toFixed(1)}
            </span>
          )}
          {product.review_count !== null && (
            <span>
              {product.review_count === 0 && product.rating === null
                ? "아직 등록된 리뷰가 없습니다."
                : `리뷰 ${formatNumber(product.review_count)}개`}
            </span>
          )}
          {product.rating === null && product.review_count === null && "리뷰 정보 없음"}
        </p>
      </div>

      {/* 상품 가격 및 현재 재고 */}
      <div className="flex items-end justify-between gap-3">
        <p className="text-3xl font-bold text-foreground">
          {product.price.toLocaleString("ko-KR")}원
        </p>
        <p className="text-sm text-muted-foreground">재고 {product.stock}개</p>
      </div>

      {/* 상품 가로, 세로, 높이 표시 */}
      <div className="grid grid-cols-3 gap-3">
        {dimensions.map((dimension) => (
          <div key={dimension.label} className="rounded-xl border border-border bg-card px-2 py-4 text-center">
            <p className="mb-2 text-sm text-muted-foreground">{dimension.label}</p>
            {/* 치수 데이터가 없는 경우 대체 문구 표시 */}
            <p className="font-bold text-foreground">
              {dimension.value !== null ? `${dimension.value} cm` : "정보 없음"}
            </p>
          </div>
        ))}
      </div>

      {/* 상품 품번 */}
      <p className="text-sm text-muted-foreground">상품번호 {product.product_code}</p>

      {/* 사용자 공간 정보 및 적합 여부 비교 기능 연결 예정 */}

      {/* 수량 선택과 장바구니 담기, 찜 기능을 제공한다. */}
      <QuantitySelector product={product} liked={liked} likeCount={likeCount} />
    </article>
  );
}
