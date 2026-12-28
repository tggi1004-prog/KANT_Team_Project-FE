# DB 사용 설명서 (자취방 장바구니 빌더)

처음 DB를 만지는 팀원을 위한 설명이에요. 이 폴더 파일은 3개예요.

| 파일         | 내용                                  |
| ------------ | ------------------------------------- |
| `schema.sql` | 테이블 7개, 트리거, 함수, 보안 설정   |
| `add-order-discount.sql` | 이미 만든 DB에 혜택 할인 추가 |
| `seed.sql`   | 꿀템 50종 데이터 + 관리자 지정 템플릿 |
| `README.md`  | 이 문서                               |

(`descriptions_draft.py`는 seed.sql의 상품 설명을 만들 때 쓴 초안이에요. 실행할 필요 없어요.)

---

## 1. 가장 중요한 원칙: DB는 서버에서만 만진다

- **로그인**: Supabase Auth(이메일·비밀번호). Next.js에서는 `@supabase/ssr`로 세션을 확인해요.
- **DB 읽기·쓰기**: Next.js **서버 액션 / 서버 컴포넌트**에서 `pg`(node-postgres)로 `DATABASE_URL`에 직접 SQL을 보내요.
- 브라우저(anon 키)로는 테이블도 함수도 **아무것도 못 써요**. 일부러 그렇게 막아 뒀어요.
  - 첫 번째 잠금: Supabase **Data API 끄기**(아래 2번).
  - 한 겹 더: 7개 테이블 모두 RLS를 켜고 정책은 0개, anon·authenticated 역할의 테이블·함수 권한도 뺐어요.
  - 서버의 pg는 테이블 주인 권한이라 이 잠금을 건너뛰고 평소처럼 쓸 수 있어요.
- 그래서 **보안은 서버 코드가 책임져요**: "누가"는 항상 서버에서 Supabase 세션으로 확인한 `user.id`만 써요.

### 하지 말아야 할 것

- ❌ 클라이언트 컴포넌트(`'use client'`)에서 `DATABASE_URL`이나 `pg`를 쓰기
- ❌ `user_id`를 폼·URL·쿼리스트링으로 받기 (`formData.get('userId')` 금지)
- ❌ `DATABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`를 `NEXT_PUBLIC_`으로 시작하는 환경 변수에 넣기
- ❌ SQL에 값을 직접 넣기: 템플릿 문자열 `` `... where id = ${id}` ``나 `"select ... " + 값`처럼 `${}`나 `+`로 값을 끼워 넣지 마세요. 값은 반드시 `$1, $2` 자리표시자로 넘겨요: `pool.query("... where id = $1", [id])`
- ❌ 주문을 `insert into orders`로 직접 만들기 → 꼭 `create_order_from_cart` 함수 사용
- ❌ `update profiles set role = ...` → 트리거가 에러를 내요(관리자 지정은 아래 3번)
- ❌ 시연·테스트 데이터에 진짜 이름·전화번호·주소 쓰기 (예: `홍길동`, `010-0000-0000`, `서울시 테스트구`)

---

## 2. 실행 순서 (처음 한 번)

1. Supabase 대시보드 → **Project Settings → Data API** → Data API **끄기**
   (이유: 우리는 브라우저에서 DB를 안 쓰니까, 공개 API 입구 자체를 닫아 두는 게 가장 확실해요. 메뉴 위치는 대시보드 버전에 따라 조금 다를 수 있어요.)
2. **SQL Editor** → New query → `schema.sql` 전체를 붙여 넣고 **Run**
3. 새 쿼리에 `seed.sql` 전체를 붙여 넣고 **Run**
4. **Table Editor**에서 `products`에 50줄이 있는지 확인

**여러 번 실행해도 안전 = 같은 내용일 때**예요.

- 같은 파일을 다시 실행하면 에러 없이 끝나요. 하지만 `schema.sql`은 이미 있는 테이블의 모양(칸·제약)을 바꾸지 않아요. 테이블 모양이 바뀐 새 버전을 받으면 **새 Supabase 프로젝트에서 처음부터** 실행하세요.
- `seed.sql`을 다시 실행하면 상품 정보(이름·가격·설명 등)는 갱신하지만, **재고(stock)·판매 상태(sale_status)·등록일(created_at)은 그대로** 둬요.
- 개발 중 데이터를 처음 상태로 되돌리려면 SQL Editor에서 아래를 실행한 뒤 `seed.sql`을 다시 실행하세요. **주문·장바구니·패키지가 모두 지워져요.**

  ```sql
  truncate public.order_items, public.orders, public.package_items, public.packages,
           public.cart_items, public.products restart identity cascade;
  ```

### 접속 주소 (DATABASE_URL)

Supabase 대시보드 → Connect → **Transaction pooler** 주소를 `.env.local`에 넣어요.

```
DATABASE_URL=postgresql://postgres.<프로젝트ref>:<비밀번호>@<지역>.pooler.supabase.com:6543/postgres
```

`pg`는 Transaction pooler에서 별도 설정 없이 동작해요. 단, 쿼리에 `name`을 붙이지 마세요(이름 붙은 prepared statement는 풀러에서 깨져요).
연결 코드는 `lib/db.ts`에 있고, 모든 쿼리는 여기서 내보내는 `pool`로 보내요.

```ts
// lib/db.ts  (서버 전용 파일, 요약)
import 'server-only';
import { Pool } from 'pg';

export const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { ... } });
```

조회 결과는 `result.rows`(배열)에 들어 있어요. 한 줄만 필요하면 `result.rows[0]`이에요.

### 상품 이미지 (next/image)

`next/image`로 상품 사진을 보여 주려면 `next.config`에 이미지 도메인을 등록해야 해요. 시드 데이터의 `image_url` 도메인은 아래 7개예요.

```ts
images: {
  remotePatterns: [
    { protocol: 'https', hostname: 'cdn.daisomall.co.kr' },
    { protocol: 'https', hostname: 'www.ikea.com' },
    { protocol: 'https', hostname: 'thumbnail.coupangcdn.com' },
    { protocol: 'https', hostname: 'prs.ohousecdn.com' },
    { protocol: 'https', hostname: '3p-image.kurly.com' },
    { protocol: 'https', hostname: 'img.netpx.co.kr' },
    { protocol: 'https', hostname: 'product.mujikorea.co.kr' },
  ],
},
```

---

## 3. 테스트 계정·관리자 계정 만들기

**테스트 계정**: 우리 사이트에서 회원가입하거나, 대시보드 → Authentication → Users → **Add user**.
가입하면 `profiles`에 한 줄이 자동으로 생겨요(트리거). 닉네임을 안 넣으면 `자취생` + 아이디 앞 6글자예요.
**테스트 계정은 지우지 말고 ban 하세요.** 주문·패키지가 있는 계정은 삭제가 막혀 있어요(기록 보존).

**관리자 계정**: 위처럼 계정을 만든 뒤, SQL Editor에서 이메일만 바꿔 실행하세요. (`seed.sql` 맨 아래에도 같은 템플릿이 있어요.)

```sql
do $$
begin
  perform set_config('kant.allow_privileged_update', 'on', true);  -- role 보호 트리거를 이 블록에서만 해제
  update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = '관리자이메일@example.com');
end;
$$;
```

---

## 4. 테이블 7개 한 줄 설명

"부모 + `_items` 자식" 패턴 하나만 익히면 돼요.

| 테이블          | 한 줄 설명                                                                                              |
| --------------- | ------------------------------------------------------------------------------------------------------- |
| `profiles`      | 회원. 로그인 계정 1개당 1줄(자동 생성). 닉네임, role(user/admin), 탈퇴 시각                             |
| `products`      | 꿀템 50종. 판매처·카테고리·가격·치수·재고·판매 상태(on_sale/hidden)·추천 영상(JSON). **품절 = stock 0** |
| `cart_items`    | 장바구니. (회원, 상품)당 1줄, 수량 1~99                                                                 |
| `orders`        | 주문 1건. 받는 사람·주소·합계·상태(paid/cancelled). 모의 결제라 만들자마자 paid                         |
| `order_items`   | 주문에 들어간 상품들. 주문할 때의 이름·가격을 복사해 둔 것                                              |
| `packages`      | 예산 패키지 1개. 공개(is_public)면 피드에 보임                                                          |
| `package_items` | 패키지에 들어간 상품과 수량. 가격은 저장하지 않고 항상 지금 가격으로 계산                               |

---

## 5. 서버에서 쓰는 함수 목록

모든 함수의 첫 번째 인자는 `p_user_id`예요. **반드시 서버에서 세션으로 확인한 `user.id`만** 넣으세요.

| 함수                                                                                    | 하는 일                                                                    | 돌려주는 값   |
| --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------- |
| `create_order_from_cart(user_id, 받는사람, 연락처, 주소, 요청id, 화면합계, 패키지id)`   | 내 장바구니로 주문 = 모의 결제 완료(paid), 주문한 상품을 장바구니에서 빼기 | 주문 id(uuid) |
| `create_order(user_id, items_json, 받는사람, 연락처, 주소, 요청id, 패키지id, 화면합계)` | 장바구니 없이 바로 주문(패키지 바로 주문 등)                               | 주문 id       |
| `cancel_order(user_id, 주문id)`                                                         | 주문 취소(paid → cancelled) + 재고 복구                                    | true          |
| `soft_delete_account(user_id)`                                                          | 회원 탈퇴(닉네임 익명화, 장바구니 비움)                                    | true          |
| `is_admin(user_id)`                                                                     | 관리자인지 확인                                                            | true/false    |
| `admin_dashboard_summary(user_id)`                                                      | 회원 수, 상품 수, 오늘 주문 수, 매출                                       | 1줄           |
| `admin_store_compare(user_id)`                                                          | 판매처별 상품 수·평균 가격·평균 평점                                       | 여러 줄       |

함수가 알아서 지켜 주는 것: 가격은 DB에서 읽기, 같은 상품 수량 합치기(최대 99), 없는 상품·숨김 상품·재고 부족(품절) 상품이 있으면 주문 전체 실패, 혜택 할인 계산(`orders.discount_amount`에 저장), 화면 결제 금액과 다르면 실패("가격이 바뀌었어요"), 같은 요청 id로 두 번 눌러도 주문 1건(두 번째는 에러 없이 같은 id), 재고 차감.

### 예시: 주문하기 (서버 액션, 한 번 호출로 끝)

```ts
"use server";
import { randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server"; // @supabase/ssr로 만든 서버용 클라이언트
import { pool } from "@/lib/db";

export async function checkout(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser(); // ← user id는 여기서만 얻는다
  if (!user) throw new Error("로그인이 필요해요");

  const requestId = String(formData.get("requestId") ?? randomUUID()); // 결제 화면 열 때 만든 값(중복 클릭 방지)
  const shown = Number(formData.get("expectedTotal")); // 화면에 보여 준 합계
  const expectedTotal = Number.isFinite(shown) ? shown : null; // 숫자가 아니면 null(비교 안 함)

  const result = await pool.query<{ order_id: string }>(
    "select public.create_order_from_cart($1, $2, $3, $4, $5, $6) as order_id",
    [
      user.id,
      String(formData.get("recipientName")),
      String(formData.get("phone")),
      String(formData.get("address")),
      requestId,
      expectedTotal,
    ],
  );

  return result.rows[0].order_id; // 이미 결제 완료(paid) 상태예요
}
```

### 예시: 장바구니 담기 (같은 상품이면 수량 더하기)

```ts
await pool.query(
  `insert into public.cart_items (user_id, product_id, quantity)
   values ($1, $2, $3)
   on conflict (user_id, product_id)
   do update set quantity = least(cart_items.quantity + excluded.quantity, 99)`,
  [user.id, productId, qty],
);
```

### 예시: 상품 목록 (숨김 상품은 빼고, 품절은 표시)

```ts
const { rows: products } = await pool.query(
  `select id, name, price, image_url, category, stock, created_at,
          (stock = 0) as is_sold_out
     from public.products
    where sale_status = 'on_sale'
    order by created_at desc`,
);
```

### 예시: 공개 패키지 피드 (탈퇴한 작성자 글은 빼기)

```ts
const { rows: feed } = await pool.query(
  `select pk.id, pk.name, pk.budget, pk.created_at, pr.nickname
     from public.packages pk
     join public.profiles pr on pr.id = pk.user_id
    where pk.is_public and pr.deleted_at is null
    order by pk.created_at desc
    limit 20`,
);
```

### 예시: 패키지 상세 (지금 가격으로 계산)

패키지는 저장할 때 가격을 기록하지 않아요. **항상 지금의 `products.price`로** 보여 줘요.
품절(`stock = 0`)이나 판매 중단(`sale_status = 'hidden'`) 상품은 목록에는 보여 주되 **"품절" / "판매 중단"으로 표시하고 합계에서는 빼요.**

```ts
// 1) 패키지 상품 목록: 전부 보여 주고, 살 수 있는지 계산 칼럼을 붙여요
const { rows: items } = await pool.query(
  `select p.id, p.name, p.image_url, p.price, pi.quantity,
          p.price * pi.quantity                              as line_total,
          (p.stock > 0 and p.sale_status = 'on_sale')        as is_available,
          case when p.sale_status = 'hidden' then '판매 중단'
               when p.stock = 0              then '품절'
               else null end                                  as unavailable_label
     from public.package_items pi
     join public.products p on p.id = pi.product_id
    where pi.package_id = $1
    order by p.id`,
  [packageId],
);

// 2) 패키지 합계: 살 수 있는 상품만 더해요
const totalResult = await pool.query<{ total: number }>(
  `select coalesce(sum(p.price * pi.quantity) filter (where p.stock > 0 and p.sale_status = 'on_sale'), 0) as total
     from public.package_items pi
     join public.products p on p.id = pi.product_id
    where pi.package_id = $1`,
  [packageId],
);
const { total } = totalResult.rows[0];
```

패키지를 읽기 전에 서버에서 "공개(`is_public`) + 작성자 미탈퇴" 또는 "내 패키지(`user_id = $1`, 값은 `[user.id]`)"인지 꼭 확인하세요.
내 것만 보여 주는 화면(장바구니, 내 주문, 내 패키지)은 쿼리에 꼭 `where user_id = $1`을 넣고 값으로 `[user.id]`를 넘기세요. DB가 대신 막아 주지 않아요.

### 예시: 관리자 페이지

```ts
// 서버 컴포넌트: 렌더링 전에 서버에서 role 확인
const {
  data: { user },
} = await supabase.auth.getUser();
const adminResult = await pool.query<{ ok: boolean }>(
  "select public.is_admin($1) as ok",
  [user?.id ?? null],
);
if (!adminResult.rows[0].ok) notFound(); // 또는 redirect('/')

const summary = (
  await pool.query("select * from public.admin_dashboard_summary($1)", [
    user!.id,
  ])
).rows[0];
const stores = (
  await pool.query("select * from public.admin_store_compare($1)", [user!.id])
).rows;
```

관리자 재고·상태 변경도 서버 액션에서 `is_admin` 확인 후 `update public.products set stock = ..., sale_status = ... where id = ...`로 해요.
품절로 만들려면 `stock = 0`, 판매 중단은 `sale_status = 'hidden'`. 상품은 지우지 말고 숨기세요(패키지에 담긴 상품은 삭제가 막혀 있어요).

### 회원 탈퇴

```ts
await pool.query("select public.soft_delete_account($1)", [user.id]);
// 로그인 차단은 서비스 롤 키로 Admin API 호출 (서버 전용)
await supabaseAdmin.auth.admin.updateUserById(user.id, {
  ban_duration: "876000h",
});
await supabase.auth.signOut();
```

---

## 6. 바뀐 칼럼 공지용 요약 (v3 → 최종)

- 테이블 4개 → **7개**: `cart_items`, `order_items`, `package_items` 추가. 장바구니가 DB로 들어왔어요(localStorage 아님).
- `orders.items`, `packages.items` jsonb 칸 삭제 → 각각 `order_items`, `package_items` 테이블로.
- `products`: `is_active` 삭제 → **`sale_status`**(`on_sale` / `hidden`). **품절은 `stock = 0`**. **`description`**, **`stock`** 추가.
- `profiles`: **`role`**(`user` / `admin`) 추가.
- `orders`: 모의 결제라 **만들자마자 `paid`**. 상태는 `paid` / `cancelled`. `pay_order` 함수 없음.
- `package_items`: 가격 칸 없음. 패키지 합계는 지금 가격으로, 품절·판매 중단 상품은 빼고 계산.
- 함수는 모두 첫 인자로 **`p_user_id`**를 받아요(auth.uid() 안 씀). `admin_brand_compare` → **`admin_store_compare`**.
- jsonb는 `products.recommend_videos` 하나만 남았어요.

import "server-only";
import { pool } from "@/lib/db";
import type { ProductRow } from "@/types/db";
import type {
GetProductsOptions,
ProductCard,
ProductSort,
} from "@/types/product";

export const Poage_SIZE = 12;

// getProductById : 숨김(hidden) 템은 null, 품절(stock=0)은 그대로 반환
export async function getProductById(id: string): Promise<ProductRow | null> {
const { rows } = await pool.query<ProductRow>(
`SELECT * FROM products WHERE id = $1 AND sale_status = 'on_sale'`,
[id],
);
return rows[0] ?? null;
}
