// 회원 상세 페이지에서 회원 탈퇴 기능을 담당하는 컴포넌트
import WithdrawButton from "./WithdrawButton";

// Next.js의 캐시 및 요청 시점 데이터 조회 관련 기능
import { io } from "next/cache";

// Next.js에서 페이지 이동을 처리하는 컴포넌트
import Link from "next/link";
import { getOrderNumbers } from "@/lib/order-number";

// 비동기 컴포넌트가 데이터를 불러오는 동안
// 대체 화면을 보여주는 React 컴포넌트
import { Suspense } from "react";

// lucide-react 라이브러리에서 화면에 사용할 아이콘 가져오기
import {
  UserRound, // 회원 프로필
  ShoppingCart, // 장바구니 및 주문
  Wallet, // 결제 금액
  CalendarDays, // 날짜
  ChevronRight, // 이동 경로 구분
} from "lucide-react";

// 회원 상세 정보 조회 함수 및 날짜 변환 함수
import { getAdminMemberById, formatMemberDate } from "@/lib/admin/members";

// 숫자와 금액을 사용자에게 보여주기 좋은 형태로 변환하는 함수
import { formatNumber, formatPrice } from "@/lib/format";

/**
 * 관리자 회원 상세 페이지
 *
 * 담당 역할
 * 1. 상단 이동 경로 표시
 * 2. 페이지 제목 표시
 * 3. MemberDetail 컴포넌트 호출
 * 4. 회원 정보 조회 중 로딩 화면 표시
 *
 * PageProps:
 * Next.js에서 제공하는 페이지 Props 타입
 *
 * "/admin/members/[id]":
 * URL에서 동적으로 회원 ID를 전달받는 경로
 *
 * 예시:
 * /admin/members/123 → id는 "123"
 *
 * params:
 * URL의 동적 경로 정보를 전달받는 속성
 */
export default function AdminMemberDetailPage({
  params,
}: PageProps<"/admin/members/[id]">) {
  return (
    // flex-col: 자식 요소를 세로 방향으로 배치
    // gap-6: 자식 요소 사이의 간격 설정
    // p-4: 기본 내부 여백
    // md:p-6: 중간 크기 이상의 화면에서는 여백 확대
    <div className="flex flex-col gap-6 p-4 md:p-6">
      {/* 
        상단 이동 경로(Breadcrumb)
        사용자가 현재 어떤 페이지에 있는지 표시

        회원 관리 > 회원 상세
      */}
      <nav className="flex items-center gap-2 text-sm text-muted-foreground">
        {/* 회원 관리 목록 페이지로 이동하는 링크 */}
        <Link href="/admin/members" className="hover:underline">
          회원 관리
        </Link>

        {/* 
          이동 경로를 구분하는 화살표 아이콘
          aria-hidden: 스크린 리더가 장식용 아이콘을 읽지 않도록 설정
        */}
        <ChevronRight size={16} aria-hidden="true" />

        {/* 현재 페이지 위치 표시 */}
        <span className="text-foreground">회원 상세</span>
      </nav>

      {/* 페이지의 대표 제목 */}
      <h1 className="font-title text-2xl text-foreground">회원 상세</h1>

      {/*
        Suspense:
        내부 컴포넌트가 비동기 데이터를 불러오는 동안
        fallback에 작성한 내용을 대신 보여줌

        데이터 조회가 완료되면 MemberDetail의 화면으로 전환
      */}
      <Suspense fallback={<p>회원 정보를 불러오는 중입니다.</p>}>
        {/* 
          부모 컴포넌트가 전달받은 params를
          자식 컴포넌트인 MemberDetail에 Props로 전달
        */}
        <MemberDetail params={params} />
      </Suspense>
    </div>
  );
}

/**
 * 회원 상세 정보 조회 및 화면 출력 컴포넌트
 *
 * 담당 역할
 * 1. URL에서 회원 ID 추출
 * 2. 해당 회원의 정보 및 주문 내역 조회
 * 3. 회원 기본 정보 출력
 * 4. 주문 통계 출력
 * 5. 주문 내역 테이블 출력
 *
 * async:
 * 함수 내부에서 await를 사용하기 위해 선언
 *
 * Pick:
 * 기존 타입에서 필요한 속성만 선택하는 TypeScript 유틸리티 타입
 *
 * PageProps 전체를 가져오는 것이 아니라
 * 그중 "params" 속성만 사용
 */
async function MemberDetail({
  params,
}: Pick<PageProps<"/admin/members/[id]">, "params">) {
  // 요청 시점에 회원 정보를 조회하기 위한 처리
  // 실제 io() 지원 여부와 동작은 설치된 Next.js 버전에 따라 확인 필요
  await io();

  /*
   * params는 비동기로 전달되는 경로 정보이므로 await 사용
   *
   * 구조 분해 할당을 통해 id 속성만 추출
   *
   * 예시:
   * URL: /admin/members/123
   * params: { id: "123" }
   * id: "123"
   */
  const { id } = await params;

  /*
   * lib 폴더에서 가져온 회원 상세 조회 함수 실행
   *
   * URL에서 추출한 id를 함수의 인자로 전달
   * 함수의 실행 결과를 구조 분해 할당으로 각각의 변수에 저장
   *
   * member: 회원 기본 정보 및 주문 통계
   * orders: 해당 회원의 주문 내역 배열
   * showAuthInfo: 인증 관련 정보 표시 여부
   *
   * await:
   * 데이터 조회가 완료될 때까지 기다린 후 다음 코드 실행
   */
  const { member, orders, showAuthInfo } = await getAdminMemberById(id);
  const numbers = await getOrderNumbers(orders);

  return (
    // Fragment: 불필요한 div 없이 여러 JSX 요소를 하나로 묶음
    <>
      {/*
        회원 기본 정보 및 주문 통계 영역

        grid-cols-1: 모바일 화면에서 1열 배치
        md:grid-cols-2: 중간 크기 화면에서 2열 배치
        xl:grid-cols-5: 큰 화면에서 5열 배치
      */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        {/*
          회원 기본 정보 카드

          rounded-xl: 카드 모서리를 둥글게 처리
          border: 테두리 적용
          bg-card: 프로젝트에 정의된 카드 배경색 적용
          p-5: 내부 여백
          md:col-span-2: 중간 크기 이상에서 2개의 열 사용
        */}
        <div className="rounded-xl border border-border bg-card p-5 md:col-span-2">
          {/* 회원 아이콘과 닉네임을 가로 방향으로 배치 */}
          <div className="flex items-center gap-4">
            {/*
              회원 프로필 아이콘의 배경

              h-14, w-14: 높이와 너비 지정
              shrink-0: 공간이 부족해도 아이콘 크기 유지
              rounded-full: 원형 모양 적용
              justify-center: 가로 중앙 정렬
              items-center: 세로 중앙 정렬
            */}
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-muted">
              {/* 회원 프로필을 나타내는 아이콘 */}
              <UserRound
                size={28}
                className="text-muted-foreground"
                aria-hidden="true"
              />
            </div>

            {/* min-w-0: 긴 닉네임이나 이메일이 부모 영역을 넘지 않도록 지원 */}
            <div className="min-w-0">
              {/*
                조회한 회원 객체에서 nickname 속성을 꺼내 출력

                wrap-break-word:
                닉네임이 길어질 경우 줄바꿈 허용
              */}
              <h2 className="font-title text-xl wrap-break-word">
                {member.nickname}
              </h2>

              {/*
                && 연산자를 이용한 조건부 렌더링

                showAuthInfo가 true이면 이메일 출력
                showAuthInfo가 false이면 이메일 영역을 표시하지 않음

                ?? (Nullish Coalescing):
                이메일 값이 null 또는 undefined이면 "-" 출력
              */}
              {showAuthInfo && (
                <p className="mt-1 text-sm text-muted-foreground wrap-break-word">
                  {member.email ?? "-"}
                </p>
              )}
            </div>
          </div>

          {/*
            dl: 설명 목록(Description List)

            dt: 항목의 이름
            dd: 항목에 해당하는 값

            예시:
            가입일       2026.12.24
            최근 로그인  2026.12.24
          */}
          <dl className="mt-5 flex flex-col gap-3 border-t border-border pt-4 text-sm">
            {/* 가입일 항목 */}
            <div className="flex justify-between gap-3">
              {/* 항목 이름 */}
              <dt className="text-muted-foreground">가입일</dt>

              {/*
                member.created_at:
                회원 가입 날짜

                formatMemberDate:
                날짜 데이터를 사용자에게 보여줄 형식으로 변환
              */}
              <dd>{formatMemberDate(member.created_at)}</dd>
            </div>

            {/*
              최근 로그인 정보에 대한 조건부 렌더링

              showAuthInfo가 true인 경우에만 표시
            */}
            {showAuthInfo && (
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">최근 로그인</dt>

                {/* 최근 로그인 시간을 날짜 표시 형식으로 변환 */}
                <dd>{formatMemberDate(member.last_sign_in_at)}</dd>
              </div>
            )}
          </dl>
        </div>

        {/* ==================== 주문 수 카드 ==================== */}

        {/*
          justify-between:
          카드 내부의 제목과 숫자를 위아래로 분리하여 배치
        */}
        <div className="flex flex-col justify-between gap-5 rounded-xl border border-border bg-card p-5">
          {/* 카드 제목 및 아이콘 */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <ShoppingCart size={20} aria-hidden="true" />
            주문 수
          </div>

          {/*
            member.order_count:
            회원의 주문 건수

            formatNumber:
            숫자를 읽기 편한 형태로 변환

            예시: 1000 → 1,000
          */}
          <p className="font-title text-2xl text-foreground">
            {formatNumber(member.order_count)}건
          </p>
        </div>

        {/* ==================== 총 주문 금액 카드 ==================== */}

        <div className="flex flex-col justify-between gap-5 rounded-xl border border-border bg-card p-5">
          {/* 카드 제목 및 지갑 아이콘 */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Wallet size={20} aria-hidden="true" />총 주문 금액
          </div>

          {/*
            member.total_amount:
            해당 회원의 총 주문 금액

            formatPrice:
            금액 데이터를 화면 표시용 형식으로 변환

            예시: 150000 → 150,000원

            text-primary:
            프로젝트의 대표 색상을 적용하여 금액 강조
          */}
          <p className="font-title text-xl text-primary">
            {formatPrice(member.total_amount)}
          </p>
        </div>

        {/* ==================== 최근 주문일 카드 ==================== */}

        <div className="flex flex-col justify-between gap-5 rounded-xl border border-border bg-card p-5">
          {/* 카드 제목 및 달력 아이콘 */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <CalendarDays size={20} aria-hidden="true" />
            최근 주문일
          </div>

          {/* 회원의 가장 최근 주문 날짜를 화면에 출력 */}
          <p className="text-lg font-semibold text-foreground">
            {formatMemberDate(member.last_order_date)}
          </p>
        </div>
      </section>

      {/* ==================== 회원 주문 내역 영역 ==================== */}

      {/*
        overflow-hidden:
        영역을 벗어나는 내용을 숨겨 카드의 둥근 모서리를 유지
      */}
      <section className="overflow-hidden rounded-xl border border-border bg-card">
        {/* 주문 내역 영역의 제목과 전체 주문 건수 */}
        <div className="flex items-center justify-between border-b border-border p-5">
          <h2 className="font-title text-lg">이 회원의 주문 내역</h2>

          {/*
            orders.length:
            조회된 주문 내역 배열의 요소 개수

            예시:
            orders = [주문1, 주문2, 주문3]
            orders.length = 3
          */}
          <span className="text-sm text-muted-foreground">
            총 {formatNumber(orders.length)}건
          </span>
        </div>

        {/* 
          overflow-x-auto:
          모바일 화면처럼 가로 공간이 부족한 경우
          테이블을 가로로 스크롤할 수 있도록 설정
        */}
        <div className="overflow-x-auto">
          {/*
            table: 표 전체
            thead: 표의 제목 영역
            tbody: 실제 데이터 영역
            tr: 하나의 행(Row)
            th: 제목 셀
            td: 데이터 셀

            w-full: 부모 영역의 전체 너비 사용
            min-w-180: 테이블의 최소 너비 설정
            text-left: 기본 텍스트 왼쪽 정렬
          */}
          <table className="w-full min-w-180 text-left text-sm">
            {/* 테이블의 열 제목 */}
            <thead className="border-b border-border bg-muted">
              <tr>
                <th className="px-5 py-4">주문번호</th>

                <th className="px-5 py-4">주문일</th>

                <th className="px-5 py-4">상품</th>

                {/* 숫자 비교가 쉽도록 금액은 오른쪽 정렬 */}
                <th className="px-5 py-4 text-right">결제 금액</th>

                {/* 주문 상태는 중앙 정렬 */}
                <th className="px-5 py-4 text-center">상태</th>
              </tr>
            </thead>

            {/* 실제 주문 데이터가 출력되는 영역 */}
            <tbody>
              {/*
                삼항 연산자를 이용한 조건부 렌더링

                조건 ? 참일 때 실행 : 거짓일 때 실행

                orders.length === 0:
                주문 내역이 없는지 확인

                true: 주문 내역이 없다는 안내 출력
                false: map()으로 주문 내역 출력
              */}
              {orders.length === 0 ? (
                <tr>
                  {/*
                    colSpan={5}:
                    테이블의 5개 열을 하나의 셀로 합침

                    주문번호, 주문일, 상품, 결제 금액, 상태
                    전체 영역에 안내 문구를 중앙 배치
                  */}
                  <td
                    colSpan={5}
                    className="py-16 text-center text-muted-foreground"
                  >
                    주문 내역이 없습니다.
                  </td>
                </tr>
              ) : (
                /*
                 * map():
                 * orders 배열의 각 주문 데이터를 JSX 요소로 변환
                 *
                 * order:
                 * 반복할 때마다 전달받는 개별 주문 객체
                 *
                 * 주문 데이터가 3개라면 tr 요소도 3개 생성
                 */
                orders.map((order) => (
                  <tr
                    // React가 각각의 주문 행을 고유하게 식별하기 위한 key
                    // 중복되지 않는 주문 ID를 사용
                    key={order.id}
                    // last:border-0: 마지막 행의 테두리 제거
                    // hover:bg-muted/50: 마우스를 올리면 배경색 변경
                    className="border-b border-border last:border-0 hover:bg-muted/50"
                  >
                    {/* 화면에는 숫자만 표시하고 상세 조회에는 회원과 주문의 UUID를 함께 전달한다. */}
                    <td className="px-5 py-4">
                      <Link
                        href={`/admin/members/${member.id}/orders/${order.id}`}
                        prefetch={false}
                        className="font-semibold whitespace-nowrap text-primary tabular-nums underline underline-offset-4"
                      >
                        {numbers.get(order.id)?.number ?? "—"}
                      </Link>
                    </td>

                    {/*
                      order.paid_at:
                      해당 주문의 결제 날짜

                      whitespace-nowrap:
                      날짜가 중간에 줄바꿈되지 않도록 설정
                    */}
                    <td className="px-5 py-4 whitespace-nowrap">
                      {formatMemberDate(order.paid_at)}
                    </td>

                    {/* 대표 상품명 및 추가 상품 수 출력 */}
                    <td className="px-5 py-4">
                      {/*
                        order.first_name:
                        주문의 대표 상품명

                        상품명이 null 또는 undefined라면 "-" 출력
                      */}
                      {order.first_name ?? "-"}

                      {/*
                        주문 상품 수가 1개보다 많은 경우에만 출력

                        order.count - 1:
                        대표 상품 1개를 제외한 나머지 개수

                        예시:
                        first_name = "수납함"
                        count = 3

                        출력: 수납함 외 2개
                      */}
                      {order.count > 1 && (
                        <span className="ml-1 text-muted-foreground">
                          외 {order.count - 1}개
                        </span>
                      )}
                    </td>

                    {/* 개별 주문의 총 결제 금액 출력 */}
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      {formatPrice(order.total_amount)}
                    </td>

                    {/* 주문 상태 표시 영역 */}
                    <td className="px-5 py-4 text-center">
                      {/*
                        템플릿 리터럴(``)을 사용하여
                        주문 상태에 따라 CSS 클래스를 동적으로 적용

                        order.status === "paid":
                        결제가 완료된 주문인지 확인

                        true:
                        대표 색상 계열의 배경과 글자색 적용

                        false:
                        경고 색상 계열의 배경과 글자색 적용

                        rounded-full: 알약 형태의 둥근 디자인
                        bg-primary/10: 대표 배경색에 10% 불투명도 적용
                      */}
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap ${
                          order.status === "paid"
                            ? "bg-primary/10 text-primary"
                            : "bg-destructive/10 text-destructive"
                        }`}
                      >
                        {/*
                          주문 상태에 따라 출력할 문구 결정

                          paid → 결제 완료
                          그 외 상태 → 주문 취소
                        */}
                        {order.status === "paid" ? "결제 완료" : "주문 취소"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ==================== 회원 탈퇴 영역 ==================== */}

      {/* 현재 조회 중인 회원 ID 전달 */}
      {/* 관리자의 로그인 세션을 유지하면서 선택한 회원만 탈퇴 처리한다. */}
      <WithdrawButton memberId={member.id} />

      {/* ==================== 회원 목록 이동 ==================== */}

      {/* justify-end: 내부 요소를 오른쪽 끝으로 배치 */}
      <div className="flex justify-end">
        {/*
          회원 상세 페이지에서 회원 관리 목록으로 돌아가는 링크

          Link를 사용하여 Next.js의 페이지 이동 기능 활용
        */}
        <Link
          href="/admin/members"
          className="rounded-lg border border-border px-5 py-3 text-sm font-semibold hover:bg-muted"
        >
          목록으로 돌아가기
        </Link>
      </div>
    </>
  );
}
