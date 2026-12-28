-- =====================================================================
-- 시연용 데이터 4/4 · 구매 기록 (2026-11-30 ~ 2026-12-29, 한국 시간)
--
-- 02_product_extras.sql, 03_members.sql을 먼저 실행하세요. (지우기: 99_delete.sql)
-- 다시 실행하면 테스트 회원 10명의 주문만 지우고 새로 만들어요. 다른 회원 주문은 건드리지 않아요.
--
--   - 주문 150건 안팎, 취소 약 8%. 난수지만 setseed로 고정해서 같은 데이터면 결과도 같아요.
--   - 가입일 이후, 상품 등록일 이후로만 주문이 생겨요. 합계는 상품 가격 × 수량으로 계산해요.
--   - 받는 사람·연락처·주소는 가짜예요. 상품 재고(stock)는 줄이지 않아요.
--   - 12/29 주문은 오전 9시 전까지만 있어요.
-- =====================================================================
begin;

do $$
declare
  -- 11/30(월)부터 12/29(화)까지 하루 주문 수. 주말과 연말에 조금 더 많아요.
  v_counts int[] := array[2,3,2,4,3,6,5, 3,3,4,3,5,7,6, 4,3,5,4,6,8,7, 5,4,6,8,9,8,7, 6,4];
  v_day date; v_n int; v_i int; v_at timestamptz; v_user uuid; v_order uuid;
  v_kinds int; v_total int; v_status text; v_seq int := 0;
begin
  if (select count(*) from public.profiles where id::text like 'd0000000-0000-4000-8000-0000000000%') <> 10 then
    raise exception '테스트 회원이 없어요. 03_members.sql을 먼저 실행해 주세요.';
  end if;

  delete from public.orders where user_id::text like 'd0000000-0000-4000-8000-0000000000%';
  perform setseed(0.29);

  -- 상품마다 인기도를 정해요. 세제곱이라 몇 개만 유난히 많이 팔려요.
  create temp table demo_weights on commit drop as
    select id, name, price, category, created_at, 0.05 + power(random(), 3) as w
      from (select * from public.products where sale_status = 'on_sale' order by id) p;

  for v_n in 1 .. array_length(v_counts, 1) loop
    v_day := date '2026-11-30' + (v_n - 1);
    for v_i in 1 .. v_counts[v_n] loop
      v_seq := v_seq + 1;
      -- 보통은 08~23시, 마지막 날은 00~08시
      v_at := (v_day::timestamp
               + make_interval(secs => case when v_day = date '2026-12-29'
                                            then floor(random() * 9 * 3600)
                                            else 8 * 3600 + floor(random() * 16 * 3600) end)
              ) at time zone 'Asia/Seoul';

      -- 그때 이미 가입한 회원 중에서 골라요. 회원마다 구매량이 달라요.
      select p.id into v_user
        from (select id, right(id::text, 2)::int as no from public.profiles
               where id::text like 'd0000000-0000-4000-8000-0000000000%' and created_at < v_at
               order by id) p
       order by -ln(1 - random()) / (array[5,3,4,1,3,2,4,2,3,1])[p.no]
       limit 1;

      v_status := case when random() < 0.08 then 'cancelled' else 'paid' end;
      v_order  := md5('kant-demo-order-' || v_seq)::uuid;
      insert into public.orders (id, user_id, status, total_amount, paid_at, recipient_name, phone, address, created_at)
      values (v_order, v_user, v_status, 0, v_at, '[TEST] 홍길동', '010-0000-0000',
              '서울시 테스트구 시연로 ' || (1 + floor(random() * 99))::int, v_at);

      -- 1~4종. 가구는 1개, 나머지는 1~3개(대부분 1개)
      v_kinds := (array[1,1,1,2,2,2,3,3,4])[1 + floor(random() * 9)::int];
      insert into public.order_items (order_id, product_id, product_name, unit_price, quantity)
      select v_order, c.id, c.name, c.price,
             case when c.category = 'furniture' then 1 else (array[1,1,1,1,2,2,3])[1 + floor(random() * 7)::int] end
        from (select w.* from demo_weights w where w.created_at <= v_at
               order by -ln(1 - random()) / w.w limit v_kinds) c;

      select sum(unit_price * quantity) into v_total from public.order_items where order_id = v_order;
      if v_total is null then
        raise exception '% 이전에 등록된 상품이 없어요. 02_product_extras.sql을 먼저 실행해 주세요.', v_at;
      end if;
      update public.orders set total_amount = v_total where id = v_order;
    end loop;
  end loop;
end;
$$;

commit;

select (created_at at time zone 'Asia/Seoul')::date as "날짜", count(*) as "주문 수",
       sum(total_amount) filter (where status = 'paid') as "매출"
  from public.orders
 where user_id::text like 'd0000000-0000-4000-8000-0000000000%'
 group by 1 order by 1;
