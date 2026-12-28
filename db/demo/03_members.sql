-- =====================================================================
-- 시연용 데이터 3/4 · 테스트 회원 10명
--
-- 실행 순서: 01_products.csv 업로드 → 02_product_extras.sql → 03_members.sql → 04_orders.sql   (지우기: 99_delete.sql)
-- 여러 번 실행해도 회원이 늘어나지 않아요. 중간에 에러가 나면 전부 취소돼요.
--
--   - 모두 가짜 회원이에요. 비밀번호가 없어서 로그인할 수 없어요(화면 표시용).
--   - auth.users에 넣으면 on_auth_user_created 트리거가 profiles를 자동으로 만들어요.
--   - 가입일을 과거로 맞추려고 kant.allow_privileged_update를 이 트랜잭션 안에서만 켜요.
-- =====================================================================
begin;

create temp table demo_members (id uuid, email text, nickname text, joined_at timestamptz) on commit drop;
insert into demo_members values
  ('d0000000-0000-4000-8000-000000000001', 'test01@example.com', '원룸탐험가',   '2026-11-21 20:14:00+09'),
  ('d0000000-0000-4000-8000-000000000002', 'test02@example.com', '수납의신',     '2026-11-24 12:37:00+09'),
  ('d0000000-0000-4000-8000-000000000003', 'test03@example.com', '자취3년차',    '2026-11-27 22:05:00+09'),
  ('d0000000-0000-4000-8000-000000000004', 'test04@example.com', '햇살드는방',   '2026-11-29 09:48:00+09'),
  ('d0000000-0000-4000-8000-000000000005', 'test05@example.com', '미니멀곰',     '2026-12-03 19:26:00+09'),
  ('d0000000-0000-4000-8000-000000000006', 'test06@example.com', '오늘도집콕',   '2026-12-07 15:11:00+09'),
  ('d0000000-0000-4000-8000-000000000007', 'test07@example.com', '다섯평살림',   '2026-12-11 21:53:00+09'),
  ('d0000000-0000-4000-8000-000000000008', 'test08@example.com', '이사준비중',   '2026-12-16 11:32:00+09'),
  ('d0000000-0000-4000-8000-000000000009', 'test09@example.com', '조명수집가',   '2026-12-20 18:40:00+09'),
  ('d0000000-0000-4000-8000-000000000010', 'test10@example.com', '새내기자취러', '2026-12-23 13:07:00+09');

-- 이미 쓰는 닉네임이면 멈춰요.
do $$
declare v text;
begin
  select string_agg(d.nickname, ', ') into v
    from demo_members d
    join public.profiles p on p.nickname = d.nickname and p.id <> d.id and p.deleted_at is null;
  if v is not null then
    raise exception '이미 있는 닉네임이에요: %  (03_members.sql에서 바꿔 주세요)', v;
  end if;
end;
$$;

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', email, '', joined_at,
       '{"provider":"email","providers":["email"]}'::jsonb,
       jsonb_build_object('nickname', nickname), joined_at, joined_at,
       '', '', '', ''
  from demo_members
on conflict (id) do nothing;

-- 가입일 맞추기 (이 트랜잭션 안에서만 보호 설정을 풀고 바로 다시 잠가요)
select set_config('kant.allow_privileged_update', 'on', true);
update public.profiles p set created_at = d.joined_at from demo_members d where p.id = d.id;
select set_config('kant.allow_privileged_update', 'off', true);

do $$
begin
  if (select count(*) from demo_members d join public.profiles p on p.id = d.id) <> 10 then
    raise exception '회원 프로필 10개가 만들어지지 않았어요. 가입 트리거(on_auth_user_created)를 확인해 주세요.';
  end if;
end;
$$;

commit;

select nickname, created_at from public.profiles
 where id::text like 'd0000000-0000-4000-8000-0000000000%' order by created_at;
