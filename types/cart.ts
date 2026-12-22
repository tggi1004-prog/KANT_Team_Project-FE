import type { ProductRow } from "./db";

/** 장바구니 화면에 표시할 상품 한 줄. ProductRow에 수량·선택 여부를 더함 */
export type CartItem = ProductRow & {
  quantity: number;
  selected: boolean;
};
