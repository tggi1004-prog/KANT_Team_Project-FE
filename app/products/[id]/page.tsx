// ⚠️ 임시 테스트 페이지입니다. getProductById 확인용이라 커밋하지 말고, 확인 후 지우세요.
// (실제 상세 화면은 이정환 님 담당입니다.)
import { notFound } from "next/navigation";
import { getProductById } from "@/lib/products";

type Props = { params: Promise<{ id: string }> };

export default async function ProductTestPage({ params }: Props) {
  const { id } = await params;

  // 주소의 id는 문자열이라 숫자 모양이 아니면 DB에 보내지 않고 404로 보냅니다.
  if (!/^\d+$/.test(id)) notFound();

  const product = await getProductById(id);
  if (!product) notFound();

  return (
    <main style={{ padding: 24 }}>
      <h1>{product.name}</h1>
      <ul>
        <li>id: {product.id}</li>
        <li>가격: {product.price}원</li>
        <li>
          재고: {product.stock}
          {product.stock === 0 ? " (품절)" : ""}
        </li>
        <li>판매 상태: {product.sale_status}</li>
        <li>
          크기(가로×깊이×높이): {product.width_cm ?? "-"} ×{" "}
          {product.depth_cm ?? "-"} × {product.height_cm ?? "-"} cm
        </li>
      </ul>
    </main>
  );
}
