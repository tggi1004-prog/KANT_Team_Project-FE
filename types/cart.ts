import type { ProductCard } from "./product";

/** 장바구니 화면에 표시할 상품 한 줄. ProductCard에 수량·선택 여부를 더함 */
export type CartItem = ProductCard & {
  quantity: number;
  selected: boolean;
};
