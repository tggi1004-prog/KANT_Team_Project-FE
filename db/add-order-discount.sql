-- 이미 만들어 둔 DB에 혜택 할인을 추가해요. (새 DB는 schema.sql에 들어 있어서 필요 없어요)
-- Supabase SQL Editor에 전체를 붙여 넣고 Run. 새 화면을 배포하기 "전에" 실행하세요.
-- 기존 주문은 할인 0원으로 남고, 데이터는 지우지 않아요. 다시 실행해도 안전해요.
begin;

alter table public.orders
  add column if not exists discount_amount int not null default 0 check (discount_amount >= 0);

-- benefit_discount: 상품 금액에 맞는 혜택 할인. 달성한 것 중 가장 큰 하나만 받아요.
--   화면에 보여 주는 lib/benefit.ts의 BENEFITS와 같아야 해요(tests/benefit.test.mjs가 확인).
create or replace function public.benefit_discount(p_subtotal bigint)
returns int
language sql
immutable
set search_path = ''
as $$
  select case
    when p_subtotal >= 150000 then 20000
    when p_subtotal >= 50000 then 3000
    when p_subtotal >= 30000 then 1000
    else 0
  end;
$$;

-- create_order: 주문 만들기 (보통은 아래 create_order_from_cart를 쓰세요)
--   p_items 예: [{"product_id": 1, "quantity": 2}, {"product_id": 5, "quantity": 1}]
--   - 가격·상품명은 DB의 products에서 읽어요(화면에서 보낸 가격은 안 믿음).
--   - 같은 상품이 여러 번 들어오면 수량을 합쳐요(1~99).
--   - 상품이 하나라도 없거나, 숨김이거나, 재고가 모자라면(품절 포함) 주문 전체가 실패해요.
--   - 혜택 할인은 여기서 계산해요. total_amount에는 할인을 뺀 금액이 들어가요.
--   - p_expected_total(화면에 보인 결제 금액)을 보내면 DB 금액과 다를 때 실패해요.
--     할인을 모르는 예전 화면이 할인 전 합계를 보내도 받아 주고, 할인된 금액으로 저장해요.
--   - 같은 p_client_request_id로 두 번 부르면 새로 만들지 않고 처음 주문 id를 돌려줘요(에러 없음).
--   - 성공하면 재고를 줄여요. 재고가 0이 되면 그게 품절이에요.
--   - 함수 하나가 한 트랜잭션이라 중간에 실패하면 전부 없던 일이 돼요.
create or replace function public.create_order(
  p_user_id            uuid,
  p_items              jsonb,
  p_recipient_name     text,
  p_phone              text,
  p_address            text,
  p_client_request_id  uuid default null,
  p_package_id         uuid default null,
  p_expected_total     int  default null
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_order_id   uuid;
  v_lines      jsonb;
  v_line_count int;
  v_ok_count   int;
  v_subtotal   bigint;
  v_discount   int;
  v_total      bigint;
begin
  if p_user_id is null or not public.is_active_user(p_user_id) then
    raise exception '로그인이 필요하거나 탈퇴한 회원이에요';
  end if;

  -- 같은 요청을 두 번 보낸 경우: 처음 만든 주문을 그대로 돌려줌
  if p_client_request_id is not null then
    select o.id into v_order_id
      from public.orders o
     where o.user_id = p_user_id and o.client_request_id = p_client_request_id;
    if v_order_id is not null then
      return v_order_id;
    end if;
  end if;

  if coalesce(btrim(p_recipient_name), '') = '' or coalesce(btrim(p_phone), '') = '' or coalesce(btrim(p_address), '') = '' then
    raise exception '받는 사람, 연락처, 주소를 모두 입력해 주세요';
  end if;

  -- p_items 형식 검사: [{product_id, quantity}, ...]
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception '주문할 상품이 없어요';
  end if;
  if exists (
    select 1
      from jsonb_array_elements(p_items) e
     where jsonb_typeof(e) <> 'object'
        or jsonb_typeof(e -> 'product_id') is distinct from 'number'
        or jsonb_typeof(e -> 'quantity')   is distinct from 'number'
  ) or exists (
    select 1
      from jsonb_array_elements(p_items) e
     where (e ->> 'quantity')::numeric <> trunc((e ->> 'quantity')::numeric)
        or (e ->> 'product_id')::numeric <> trunc((e ->> 'product_id')::numeric)
        or (e ->> 'quantity')::numeric not between 1 and 99
  ) then
    raise exception '상품 목록 형식이 잘못됐어요 (product_id, quantity 1~99)';
  end if;

  -- 같은 상품이 여러 번 들어오면 수량을 합쳐요 (GROUP BY product_id)
  select jsonb_agg(jsonb_build_object('product_id', s.product_id, 'quantity', s.quantity)), count(*)
    into v_lines, v_line_count
    from (
      select (e ->> 'product_id')::bigint as product_id, sum((e ->> 'quantity')::int) as quantity
        from jsonb_array_elements(p_items) e
       group by 1
    ) s;

  if exists (select 1 from jsonb_array_elements(v_lines) l where (l ->> 'quantity')::int > 99) then
    raise exception '한 상품은 99개까지만 주문할 수 있어요';
  end if;

  -- 주문할 상품 줄을 id 순서로 잠가요(동시에 주문해도 재고가 꼬이지 않게)
  perform 1
     from public.products p
    where p.id in (select (l ->> 'product_id')::bigint from jsonb_array_elements(v_lines) l)
    order by p.id
      for update;

  -- 판매 가능 여부 확인 + 합계 계산
  select count(*), sum(p.price::bigint * (l ->> 'quantity')::int)
    into v_ok_count, v_subtotal
    from jsonb_array_elements(v_lines) l
    join public.products p on p.id = (l ->> 'product_id')::bigint
   where p.sale_status = 'on_sale'
     and p.stock >= (l ->> 'quantity')::int;

  if v_ok_count <> v_line_count then
    raise exception '없는 상품, 숨김 상품, 또는 재고가 모자란(품절) 상품이 있어요';
  end if;
  if v_subtotal > 2147483647 then
    raise exception '주문 금액이 너무 커요';
  end if;
  v_discount := public.benefit_discount(v_subtotal);
  v_total := v_subtotal - v_discount;
  if p_expected_total is not null and p_expected_total not in (v_total, v_subtotal) then
    raise exception '가격이 바뀌었어요 (화면 %원, 현재 %원)', p_expected_total, v_total;
  end if;

  -- 패키지에서 주문한 경우: 내 패키지이거나, 공개 + 작성자 미탈퇴 패키지여야 해요
  if p_package_id is not null and not exists (
    select 1 from public.packages pk
     where pk.id = p_package_id
       and (pk.user_id = p_user_id or (pk.is_public and public.is_active_user(pk.user_id)))
  ) then
    raise exception '볼 수 없는 패키지예요';
  end if;

  -- 모의 결제: 만드는 순간 결제 완료
  insert into public.orders (user_id, package_id, status, total_amount, discount_amount, payment_method, paid_at,
                             recipient_name, phone, address, client_request_id)
  values (p_user_id, p_package_id, 'paid', v_total::int, v_discount, 'mock_card', now(),
          p_recipient_name, p_phone, p_address, p_client_request_id)
  on conflict (user_id, client_request_id) do nothing
  returning id into v_order_id;

  if v_order_id is null then
    -- 거의 동시에 같은 요청이 먼저 들어간 경우: 그 주문을 돌려줌(재고는 안 건드림)
    select o.id into v_order_id
      from public.orders o
     where o.user_id = p_user_id and o.client_request_id = p_client_request_id;
    return v_order_id;
  end if;

  insert into public.order_items (order_id, product_id, product_name, unit_price, quantity)
  select v_order_id, p.id, p.name, p.price, (l ->> 'quantity')::int
    from jsonb_array_elements(v_lines) l
    join public.products p on p.id = (l ->> 'product_id')::bigint;

  update public.products p
     set stock = p.stock - (l ->> 'quantity')::int
    from jsonb_array_elements(v_lines) l
   where p.id = (l ->> 'product_id')::bigint;

  return v_order_id;
end;
$$;

-- 새로 만든 함수도 Supabase 공개 API로는 부를 수 없게 막아요.
revoke execute on function public.benefit_discount(bigint) from public, anon, authenticated;

commit;
