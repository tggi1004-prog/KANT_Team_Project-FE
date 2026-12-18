// 상품의 기본 정보 타입 정의 -dy
export type Product = {
  id: number;
  name: string;
  price: number;
  image: string;
};

// 기존 Product 타입에 장바구니 전용 속성 추가 -dy
export type CartItem = Product & {
  qty: number;
  selected: boolean;
};
