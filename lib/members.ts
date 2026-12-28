// 클라이언트 컴포넌트에서 DB 관련 코드를 직접 가져오는 것을 방지
import "server-only";

// 주문 및 주문 상품의 데이터 타입
import type { OrderRow, OrderItemRow } from "@/types/db";

// 회원 데이터 타입
import type { Member } from "@/types/member";

// PostgreSQL 연결 객체
import { pool } from "./db";

// 회원 ID(UUID)를 기준으로 회원 프로필 한 건 조회
// 조회 결과가 없으면 undefined 반환
export async function getMember(id: string): Promise<Member | undefined> {
  // $1에 UUID를 별도로 바인딩하고, 탈퇴 여부는 조회 결과를 사용하는 인증 함수에서 판단한다.
  const result = await pool.query<Member>(
    "SELECT id, nickname, role, deleted_at, created_at FROM public.profiles WHERE id = $1",
    [id],
  );

  // 조회 결과 배열에서 첫 번째 회원 정보 반환
  return result.rows[0];
}

// 로그인한 회원의 닉네임 수정
// userId는 서버에서 인증한 회원 ID를 전달받아 사용
export async function updateNickname(userId: string, nickname: string) {
  // $1은 회원 ID, $2는 변경할 닉네임
  // deleted_at IS NULL 조건으로 탈퇴 회원의 정보 수정 방지
  const result = await pool.query(
    "UPDATE public.profiles SET nickname = $2 WHERE id = $1 AND deleted_at IS NULL",
    [userId, nickname],
  );

  // 수정된 데이터가 정확히 1건이면 true, 아니면 false 반환
  return result.rowCount === 1;
}

// 회원 탈퇴 처리 (Soft Delete)
// DB에 정의된 soft_delete_account 함수를 호출하여
// 탈퇴 일시 기록, 닉네임 변경, 장바구니 삭제 처리
export async function withdrawMember(userId: string) {
  await pool.query("SELECT public.soft_delete_account($1)", [userId]);
}

// 기존 OrderRow 타입에서 주문 요약에 필요한 속성만 추출
// 주문 ID, 주문 상태, 총 결제 금액, 결제 일시
type Summary = Pick<OrderRow, "id" | "status" | "total_amount" | "paid_at">;

// 기존 OrderItemRow 타입에서 주문 상품에 필요한 속성만 추출
// 이름과 단가는 주문 당시 값을 쓰고, 현재 공개된 상품만 이미지와 상세 링크를 제공한다.
type Item = Pick<
  OrderItemRow,
  "product_id" | "product_name" | "unit_price" | "quantity"
> & {
  image_url: string | null;
};

// 로그인한 회원의 전체 주문 내역 조회
export async function getMemberOrders(userId: string) {
  // Summary 타입에 대표 상품명과 주문 상품 항목 수를 추가
  const result = await pool.query<
    Summary & { first_name: string | null; count: number }
  >(
    `SELECT o.id, o.status, o.total_amount, o.paid_at,
            (array_agg(i.product_name ORDER BY i.id))[1] AS first_name,
            count(i.id)::int AS count
       FROM public.orders o LEFT JOIN public.order_items i ON i.order_id = o.id
      WHERE o.user_id = $1
      GROUP BY o.id ORDER BY o.paid_at DESC, o.id DESC`,
    [userId],
  );

  // 주문 상품이 없는 경우에도 주문은 남고 대표 상품명은 null, 항목 수는 0이 된다.
  // LEFT JOIN은 주문과 주문 상품 테이블을 연결
  // array_agg는 상품명을 배열로 묶고 첫 번째 상품명을 추출
  // count는 주문별 상품 항목 수를 계산 (수량 합계와 다름)
  // GROUP BY는 주문 ID를 기준으로 상품들을 하나의 주문으로 묶음
  // ORDER BY DESC는 최근 결제한 주문부터 내림차순 정렬

  // 전체 주문 목록을 배열로 반환
  return result.rows;
}

// 로그인한 회원의 특정 주문 상세 조회
export async function getMemberOrder(userId: string, orderId: string) {
  // 주문 요약 정보에 배송받는 사람, 연락처, 주소, 상품 목록 추가
  // 주문 당시 저장된 상품명과 단가를 사용하여
  // 이후 상품 가격이 변경되어도 기존 주문 내역을 유지
  const result = await pool.query<
    Summary &
      Pick<
        OrderRow,
        "discount_amount" | "recipient_name" | "phone" | "address"
      > & { items: Item[] }
  >(
    //  DB에 할인 금액 컬럼이 없는 경우에도 주문 상세를 조회할 수 있도록
    //  JSON으로 변환하여 할인 금액을 추출하고, 없으면 0원으로 처리
    `SELECT o.id, o.status, o.total_amount, o.paid_at,
            COALESCE((to_jsonb(o)->>'discount_amount')::int, 0) AS discount_amount,
            o.recipient_name,o.phone, o.address,
            COALESCE(json_agg(json_build_object(
              'product_id', p.id, 'image_url', p.image_url,
              'product_name', i.product_name, 'unit_price', i.unit_price,
              'quantity', i.quantity
            ) ORDER BY i.id) FILTER (WHERE i.id IS NOT NULL), '[]') AS items
       FROM public.orders o LEFT JOIN public.order_items i ON i.order_id = o.id
       LEFT JOIN public.products p ON p.id = i.product_id AND p.sale_status = 'on_sale'
      WHERE o.user_id = $1 AND o.id = $2 GROUP BY o.id`,
    [userId, orderId],
  );

  // json_build_object는 각 상품 정보를 JSON 객체로 생성
  // json_agg는 여러 상품 객체를 하나의 배열로 묶음
  // FILTER는 상품 정보가 없는 행을 배열에서 제외
  // COALESCE는 상품 목록이 NULL이면 빈 배열로 대체
  // 회원 ID와 주문 ID를 함께 검사하여 다른 회원의 주문 조회 방지

  // 주문 정보가 존재하면 첫 번째 결과를 반환하고 없으면 null 반환
  return result.rows[0] ?? null;
}

// 로그인한 회원의 주문 취소 처리
// DB에 정의된 cancel_order 함수에서 주문 소유자와 결제 상태 확인
// 결제 완료 상태인 주문만 취소하고 상품 재고 복구
export async function cancelMemberOrder(userId: string, orderId: string) {
  await pool.query("SELECT public.cancel_order($1, $2)", [userId, orderId]);
}

// 상품 찜만 확인한다. 같은 테이블의 패키지 좋아요는 변경하지 않는다.
export async function likedProductIds(userId: string, ids: number[]) {
  const { rows } = await pool.query<{ product_id: number }>(
    "SELECT product_id FROM public.likes WHERE user_id = $1 AND product_id = ANY($2::bigint[])",
    [userId, ids],
  );
  return new Set(rows.map((row) => row.product_id));
}

export async function hasProductLike(userId: string, productId: number) {
  const result = await pool.query(
    "SELECT 1 FROM public.likes WHERE user_id = $1 AND product_id = $2",
    [userId, productId],
  );
  return result.rowCount === 1;
}

// 같은 요청이 반복되어도 회원·상품당 찜 한 건만 유지한다.
export async function setProductLike(
  userId: string,
  productId: number,
  liked: boolean,
) {
  if (!liked) {
    await pool.query(
      "DELETE FROM public.likes WHERE user_id = $1 AND product_id = $2",
      [userId, productId],
    );
    return;
  }
  const result = await pool.query(
    `INSERT INTO public.likes (user_id, product_id)
     SELECT $1, id FROM public.products WHERE id = $2 AND sale_status = 'on_sale'
     ON CONFLICT (user_id, product_id) DO NOTHING`,
    [userId, productId],
  );
  if (!result.rowCount && !(await hasProductLike(userId, productId))) {
    throw new Error("상품을 확인할 수 없습니다.");
  }
}
