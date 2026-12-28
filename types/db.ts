// db/schema.sql의 테이블 7개를 그대로 옮긴 타입입니다. schema.sql이 바뀌면 여기도 같이 고쳐요.
// - uuid → string, timestamptz → Date, jsonb → 객체(pg가 자동으로 풀어 줌)
// - numeric·bigint는 lib/db.ts에서 number로 바꿔 주므로 여기서도 number입니다.

// ---- CHECK 제약 값 ----

/** 판매처 (products.store) */
export type Store =
  | "daiso"
  | "ikea"
  | "kurly"
  | "ohouse"
  | "netpx"
  | "muji"
  | "coupang";

/** 서비스 대분류 slug (products.category) */
export type ProductCategory =
  | "storage"
  | "kitchen"
  | "bath-cleaning"
  | "lighting"
  | "furniture"
  | "living"
  | "fabric";

/** 판매 상태. 품절은 상태가 아니라 stock = 0 */
export type SaleStatus = "on_sale" | "hidden";

/** 회원 권한 (profiles.role) */
export type ProfileRole = "user" | "admin";

/** 주문 상태 (orders.status) */
export type OrderStatus = "paid" | "cancelled";

/** 결제 수단 (orders.payment_method) — 모의 결제만 */
export type PaymentMethod = "mock_card";

/** products.recommend_videos 배열의 한 칸 */
export type RecommendVideo = {
  platform: string; // seed 기준 "youtube" | "youtube_shorts"
  url: string;
  channel: string;
  title: string;
};

// ---- 테이블 한 줄(row) 타입 ----

/** profiles: 회원 */
export type ProfileRow = {
  id: string;
  nickname: string;
  role: ProfileRole;
  deleted_at: Date | null;
  created_at: Date;
};

/** products: 상품(꿀템) */
export type ProductRow = {
  id: number;
  store: Store;
  product_code: string;
  brand: string | null;
  name: string;
  description: string;
  category: ProductCategory;
  source_category: string | null;
  price: number;
  stock: number;
  sale_status: SaleStatus;
  width_cm: number | null;
  depth_cm: number | null;
  height_cm: number | null;
  rating: number | null;
  review_count: number | null;
  tags: string[];
  image_url: string | null;
  source_url: string;
  recommend_videos: RecommendVideo[];
  created_at: Date;
};

/** cart_items: 장바구니 (user_id, product_id)가 기본 키 */
export type CartItemRow = {
  user_id: string;
  product_id: number;
  quantity: number;
  added_at: Date;
};

/** orders: 주문 1건 */
export type OrderRow = {
  id: string;
  user_id: string;
  package_id: string | null;
  status: OrderStatus;
  /** 실제 결제 금액(할인을 뺀 뒤) */
  total_amount: number;
  discount_amount: number;
  payment_method: PaymentMethod;
  paid_at: Date;
  recipient_name: string;
  phone: string;
  address: string;
  client_request_id: string | null;
  created_at: Date;
};

/** order_items: 주문 당시 상품명·가격 스냅샷 */
export type OrderItemRow = {
  id: number;
  order_id: string;
  product_id: number | null;
  product_name: string;
  unit_price: number;
  quantity: number;
};

/** packages: 예산 패키지 */
export type PackageRow = {
  id: string;
  user_id: string;
  name: string;
  budget: number;
  is_public: boolean;
  created_at: Date;
  updated_at: Date;
};

/** package_items: 패키지에 담긴 상품 (package_id, product_id)가 기본 키 */
export type PackageItemRow = {
  package_id: string;
  product_id: number;
  quantity: number;
};
