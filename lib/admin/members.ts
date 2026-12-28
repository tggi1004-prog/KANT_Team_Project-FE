// DB 조회 코드가 클라이언트 컴포넌트에 포함되지 않도록 서버 전용 모듈로 지정한다.
import "server-only";

// 프로젝트에서 공통으로 사용하는 PostgreSQL 연결 풀이다. pool.query()로 SQL을 실행한다.
import { pool } from "@/lib/db";

// 현재 로그인한 회원이 관리자인지 확인한다. 권한이 없으면 404 화면으로 연결한다.
import { requireAdmin } from "@/lib/auth";

// 마이페이지에서 쓰는 주문 조회 함수를 재사용해 선택한 회원의 주문 내역을 가져온다.
import { getMemberOrders } from "@/lib/members";

// 잘못된 회원 주소나 존재하지 않는 회원을 요청하면 현재 페이지 렌더링을 중단한다.
import { notFound } from "next/navigation";

// 회원 관리 목록에서 한 페이지에 보여 줄 회원 수다. 현재는 10명씩 조회한다.
const PAGE_SIZE = 10;

// true이면 Supabase의 auth.users를 연결해 이메일과 최근 로그인 시각을 조회한다.
// false이면 닉네임으로만 검색하고 이메일과 최근 로그인 시각은 null로 반환한다.
const USE_AUTH_INFO = false;

// 목록과 상세 화면에서 공통으로 사용할 회원 한 명의 조회 결과다.
// 이 타입은 TypeScript에서 사용하며 실제 반환값은 아래 SELECT 문으로 결정된다.
export type AdminMember = {
  // 회원의 고유 식별자(UUID). 닉네임이 같아도 이 값으로 회원을 구분한다.
  id: string;
  // 관리자 화면에서 회원 이름으로 표시할 프로필 닉네임이다.
  nickname: string;
  // 인증 계정의 이메일이다. 인증 정보를 조회하지 않거나 값이 없으면 null이다.
  email: string | null;
  // 회원 프로필이 생성된 시각으로, 화면에서는 가입일로 표시한다.
  created_at: Date;
  // 마지막 로그인 시각이다. 로그인 기록이 없는 경우에도 null일 수 있다.
  last_sign_in_at: Date | null;
  // 회원의 주문 건수다. 한 주문에 상품이 여러 개 있어도 한 건으로 센다.
  order_count: number;
  // 해당 회원의 주문 금액 합계다. 현재 집계에는 취소된 주문 금액도 포함된다.
  total_amount: number;
  // 가장 최근 주문이 생성된 시각이다. 주문한 적이 없으면 null이다.
  last_order_date: Date | null;
};

// p는 회원 프로필, u는 인증 계정의 별칭이다. 두 테이블은 같은 회원 UUID를 사용한다.
// LEFT JOIN으로 연결해 인증 정보가 없는 경우에도 프로필 행은 남긴다.
const authJoin = USE_AUTH_INFO ? "LEFT JOIN auth.users u ON u.id = p.id" : "";

// 인증 정보를 사용하지 않을 때도 같은 컬럼명을 반환해 화면에서 동일한 타입을 쓸 수 있게 한다.
// ::text와 ::timestamp는 PostgreSQL에서 null 값의 자료형을 지정하는 문법이다.
const authColumns = USE_AUTH_INFO
  ? "u.email, u.last_sign_in_at"
  : "Null ::text As email, Null ::timestamp As last_sign_in_at";

// 인증 정보를 조회할 때만 집계 대상이 아닌 이메일과 로그인 시각을 GROUP BY에 추가한다.
// 앞쪽 쉼표도 함께 넣어 비활성화했을 때 GROUP BY p.id 뒤에 쉼표가 남지 않게 한다.
// 이메일과 최근 로그인 시각을 SELECT에 추가할 때만 GROUP BY에도 두 컬럼을 포함한다.
const authGroup = USE_AUTH_INFO ? ", u.email, u.last_sign_in_at" : "";

// 회원 목록과 상세 조회가 함께 사용하는 SQL이다. 각 함수에서 WHERE와 GROUP BY를 이어 붙인다.
// p를 기준으로 주문 테이블 o를 LEFT JOIN하므로 주문이 없는 회원도 조회된다.
// COUNT(o.id)는 null을 세지 않아 주문이 없는 회원의 주문 수가 0이 된다.
// SUM은 주문이 없으면 null을 반환하므로 COALESCE로 합계를 0원으로 바꾼다.
// MAX(o.created_at)은 주문 날짜 중 가장 늦은 시각을 찾는다. 주문 상태는 따로 필터링하지 않는다.
const memberQuery = `
SELECT p.id, p.nickname, p.created_at, ${authColumns}, COUNT(o.id) AS order_count, COALESCE(SUM(o.total_amount), 0) AS total_amount, MAX(o.created_at) AS last_order_date
FROM public.profiles p
${authJoin}
LEFT JOIN public.orders o ON o.user_id = p.id`;

// 관리자 회원 목록 조회. 검색어와 페이지를 생략하면 전체 일반 회원 중 첫 페이지를 반환한다.
export async function getAdminMembers(keyword: string = "", page: number = 1) {
  // 회원 목록도 상세 조회와 동일하게 관리자만 조회할 수 있다.
  await requireAdmin();
  // 검색어 양쪽의 공백만 제거한다. 닉네임 중간에 있는 공백은 유지한다.
  const search = keyword.trim();
  // ILIKE는 영문 대소문자를 구분하지 않는다. $1에는 아래에서 %검색어% 형태의 값을 전달한다.
  // 인증 정보를 사용하는 경우 닉네임 또는 이메일 중 하나에 검색어가 포함되면 조회한다.
  const searchCondition = USE_AUTH_INFO
    ? `(p.nickname ILIKE $1 OR u.email ILIKE $1)`
    : `(p.nickname ILIKE $1)`;
  // 탈퇴하지 않은 일반 회원만 대상으로 한다. 전체 건수와 목록에 같은 조건을 사용한다.
  const where = `WHERE p.deleted_at IS NULL AND p.role = 'user' AND ${searchCondition}`;
  // 페이지 수를 계산하기 위해 검색 조건에 맞는 회원 수를 먼저 센다.
  // 이때 주문 테이블을 연결하지 않으므로 주문이 여러 건인 회원도 한 번만 집계된다.
  const countResult = await pool.query<{ total: number }>(
    `SELECT COUNT(*) AS total FROM public.profiles p ${authJoin} ${where}`,
    [`%${search}%`],
  );
  // COUNT 쿼리는 결과가 없어도 한 행을 반환하며 이때 total은 0이다.
  const total = countResult.rows[0].total;
  // 전체 회원 수를 페이지 크기로 나누고 올림한다. 21명이면 3페이지, 0명이면 최소 1페이지다.
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // 페이지 번호가 안전한 정수가 아니면 1을 사용한다. 정수라면 1부터 마지막 페이지 사이로 제한한다.
  const currentPage = Number.isSafeInteger(page)
    ? Math.min(Math.max(page, 1), totalPages)
    : 1;
  // 현재 페이지 앞에서 건너뛸 회원 수다. 1페이지는 0명, 2페이지는 10명을 건너뛴다.
  const offset = (currentPage - 1) * PAGE_SIZE;
  // 회원 ID별로 주문을 묶고 최근 가입순으로 정렬한다. 가입 시각이 같으면 ID로 순서를 고정한다.
  // $1은 검색 패턴, $2는 최대 조회 수(LIMIT), $3은 건너뛸 수(OFFSET)다. 값은 SQL과 분리해 전달한다.
  const result = await pool.query<AdminMember>(
    `${memberQuery} ${where} GROUP BY p.id${authGroup} ORDER BY p.created_at DESC, p.id DESC LIMIT $2 OFFSET $3`,
    [`%${search}%`, PAGE_SIZE, offset],
  );
  // 현재 페이지의 회원 목록과 검색 결과 전체 건수, 페이지 정보, 인증 정보 표시 여부를 반환한다.
  return {
    members: result.rows,
    total,
    totalPages,
    currentPage,
    showAuthInfo: USE_AUTH_INFO,
  };
}

// 회원 상세 조회. 주소로 직접 접근할 수 있으므로 목록에서 검사했더라도 관리자 권한을 다시 확인한다.
export async function getAdminMemberById(id: string) {
  await requireAdmin();

  // 주소에 입력된 값이 8-4-4-4-12자리의 16진수 UUID 형태인지 확인한다.
  // 잘못된 값을 DB의 uuid 컬럼과 비교하면서 오류가 발생하지 않도록 조회 전에 검사한다.
  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidPattern.test(id)) {
    notFound();
  }
  // $1에 전달한 회원 ID로 주문을 집계한다. 목록과 달리 여기서는 역할이나 탈퇴 여부로 제외하지 않는다.
  const result = await pool.query<AdminMember>(
    `${memberQuery} WHERE p.id = $1 GROUP BY p.id${authGroup}`,
    [id],
  );
  // 형식이 올바른 UUID라도 실제 회원이 없을 수 있으므로 첫 번째 행의 존재 여부를 확인한다.
  const member = result.rows[0];
  if (!member) {
    notFound();
  }
  // 회원 정보가 확인된 뒤에만 해당 회원의 주문 목록을 조회한다. 주문이 없으면 빈 배열이다.
  const orders = await getMemberOrders(id);
  // 상세 화면에서 사용할 회원 정보, 주문 목록, 인증 정보 표시 여부를 함께 반환한다.
  return {
    member,
    orders,
    showAuthInfo: USE_AUTH_INFO,
  };
}
// 가입일, 최근 로그인, 최근 주문일에 공통으로 사용하는 날짜 표시 함수다.
export function formatMemberDate(date: Date | null) {
  // 로그인이나 주문 기록이 없으면 날짜 대신 하이픈을 표시한다.
  if (!date) return "-";

  // sv-SE의 연-월-일 순서와 24시간 표기를 사용한다. 예시 2026-12-24 09:05
  // 서버 위치에 관계없이 한국 시간으로 표시하고 월, 일, 시, 분은 두 자리로 맞춘다.
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
