import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { Search, ChevronRight } from "lucide-react";
import { getAdminMembers, formatMemberDate } from "@/lib/admin/members";
import { formatNumber, formatPrice } from "@/lib/format";

// 회원 관리 페이지
export default function AdminMembersPage({
  searchParams,
}: PageProps<"/admin/members">) {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <h1 className="font-title text-2xl text-foreground">회원 관리</h1>

      {/* 회원 목록 로딩 처리 */}
      <Suspense fallback={<p>회원 정보를 불러오는 중입니다.</p>}>
        <MemberList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

// 회원 목록 조회 및 출력
async function MemberList({
  searchParams,
}: Pick<PageProps<"/admin/members">, "searchParams">) {
  // 실제 사용자 요청 이후에 회원 정보 조회
  await io();

  // URL에서 검색어와 페이지 번호 가져오기
  const params = await searchParams;

  const keyword = typeof params.keyword === "string" ? params.keyword : "";

  const page = typeof params.page === "string" ? Number(params.page) : 1;

  // 회원 목록 및 페이지 정보 조회
  const { members, total, totalPages, currentPage, showAuthInfo } =
    await getAdminMembers(keyword, page);

  // 검색어를 유지하면서 페이지 이동
  function pageUrl(pageNumber: number) {
    const query = new URLSearchParams();

    if (keyword) {
      query.set("keyword", keyword);
    }

    query.set("page", String(pageNumber));

    return `/admin/members?${query.toString()}`;
  }

  // 페이지 번호를 최대 5개씩 표시
  // 페이지당 회원 수와 화면에 보이는 페이지 번호 개수는 별개다. 6페이지부터는 6~10을 표시한다.
  const startPage = Math.floor((currentPage - 1) / 5) * 5 + 1;
  const endPage = Math.min(startPage + 4, totalPages);

  return (
    <>
      {/* 회원 검색 */}
      <form
        key={keyword}
        action="/admin/members"
        method="get"
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <Search
            size={18}
            aria-hidden="true"
            className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
          />

          <input
            type="search"
            name="keyword"
            aria-label="회원 검색"
            defaultValue={keyword}
            placeholder={
              showAuthInfo ? "닉네임이나 이메일로 검색" : "닉네임으로 검색"
            }
            className="w-full rounded-lg border border-input bg-background py-3 pr-4 pl-10 text-sm"
          />
        </div>

        <button
          type="submit"
          className="cursor-pointer rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
        >
          검색
        </button>
      </form>

      {/* 전체 회원 수 및 검색 결과 */}
      <div className="flex items-center gap-3">
        <span className="rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground">
          {keyword ? "검색 결과" : "전체"} {formatNumber(total)}명
        </span>

        {/* 30번 시안 초안. 별도 비활성 상태와 검색 결과별 집계가 정해진 뒤 연결한다.
        {(["active", "inactive"] as const).map((status) => (
          <Link key={status} href={{ pathname: "/admin/members", query: { keyword, status } }}
            className="rounded-full border border-border px-4 py-2 text-sm">
            {status === "active" ? "활성" : "비활성"} {formatNumber(counts[status])}명
          </Link>
        ))}
        */}
        {keyword && (
          <Link
            href="/admin/members"
            className="text-sm text-muted-foreground hover:underline"
          >
            검색 초기화
          </Link>
        )}
      </div>

      {/* 회원 목록 테이블 */}
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-160 text-left text-sm">
          <thead className="border-b border-border bg-muted">
            <tr>
              <th className="px-5 py-4">닉네임</th>

              {showAuthInfo && <th className="px-5 py-4">이메일</th>}

              <th className="px-5 py-4">가입일</th>

              <th className="px-5 py-4 text-right">주문 수</th>

              <th className="px-5 py-4 text-right">총 주문 금액</th>

              {/* 상태 열을 켤 때 빈 목록의 colSpan도 1 늘린다.
              <th className="px-5 py-4">상태</th>
              */}
              <th className="px-5 py-4 text-center">상세</th>
            </tr>
          </thead>

          <tbody>
            {/* 회원 목록이 없는 경우 */}
            {members.length === 0 ? (
              <tr>
                <td
                  colSpan={showAuthInfo ? 6 : 5}
                  className="py-16 text-center text-muted-foreground"
                >
                  {keyword
                    ? "검색 결과가 없습니다."
                    : "등록된 회원이 없습니다."}
                </td>
              </tr>
            ) : (
              // 회원 목록 반복 출력
              members.map((member) => (
                <tr
                  key={member.id}
                  className="border-b border-border last:border-0 hover:bg-muted/50"
                >
                  {/* 닉네임 클릭 시 회원 상세 이동 */}
                  <td className="px-5 py-4">
                    <Link
                      href={`/admin/members/${member.id}`}
                      className="font-semibold text-primary underline"
                    >
                      {member.nickname}
                    </Link>
                  </td>

                  {/* 이메일 조회 설정에 따라 표시 */}
                  {showAuthInfo && (
                    <td className="px-5 py-4">{member.email ?? "-"}</td>
                  )}

                  {/* 가입일 */}
                  <td className="px-5 py-4">
                    {formatMemberDate(member.created_at)}
                  </td>

                  {/* 주문 수 */}
                  <td className="px-5 py-4 text-right">
                    {formatNumber(member.order_count)}건
                  </td>

                  {/* 총 주문 금액 */}
                  <td className="px-5 py-4 text-right">
                    {formatPrice(member.total_amount)}
                  </td>

                  {/* 비활성화는 탈퇴와 다르므로 deleted_at으로 판단하지 않는다.
                  <td className="px-5 py-4">
                    <span className={member.isActive ? "rounded bg-muted px-2 py-1" : "rounded border border-dashed px-2 py-1"}>
                      {member.isActive ? "활성" : "비활성"}
                    </span>
                  </td>
                  */}
                  {/* 회원 상세 페이지 이동 */}
                  <td className="px-5 py-4 text-center">
                    <Link
                      href={`/admin/members/${member.id}`}
                      aria-label={`${member.nickname} 회원 상세 보기`}
                      className="inline-flex hover:text-primary"
                    >
                      <ChevronRight size={18} />
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* 회원 수 및 페이지네이션 */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          총 {formatNumber(total)}명 · 최근 가입순
        </p>

        {totalPages > 1 && (
          <nav
            aria-label="회원 목록 페이지"
            className="flex items-center gap-2"
          >
            {/* 이전 페이지 */}
            {currentPage > 1 && (
              <Link
                href={pageUrl(currentPage - 1)}
                className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted"
              >
                이전
              </Link>
            )}

            {/* 페이지 번호 */}
            {Array.from({ length: endPage - startPage + 1 }, (_, index) => {
              const pageNumber = startPage + index;

              return (
                <Link
                  key={pageNumber}
                  href={pageUrl(pageNumber)}
                  aria-current={currentPage === pageNumber ? "page" : undefined}
                  className={`rounded-lg border px-3 py-2 text-sm ${
                    currentPage === pageNumber
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border hover:bg-muted"
                  }`}
                >
                  {pageNumber}
                </Link>
              );
            })}

            {/* 다음 페이지 */}
            {currentPage < totalPages && (
              <Link
                href={pageUrl(currentPage + 1)}
                className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted"
              >
                다음
              </Link>
            )}
          </nav>
        )}
      </div>
    </>
  );
}
