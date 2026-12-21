import "server-only";
import { Suspense, type ReactNode } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber, formatShortDate } from "@/lib/format";
import type { DashboardRange } from "@/lib/admin/range";
import {
  getMemberTotal,
  getNewMemberCount,
  getOrderCountSummary,
  getProductSummary,
  getRevenueTotal,
} from "@/lib/admin/summary";

const GRID = "grid gap-4 sm:grid-cols-2 lg:grid-cols-4";

/** 카드 제목. 데이터 조회와 무관해서 로딩 중에도 같은 제목을 보여줌 */
const TITLES = {
  members: "전체 회원 수",
  products: "상품 수",
  revenue: "매출 합계",
} as const;

/**
 * 기간 이름. 주문 수 카드 제목과 신규 가입 문구가 같이 써서 두 표기가 항상 같음.
 * 직접 고른 기간은 "26.12.20 ~ 26.12.21"(하루면 날짜 하나)
 */
function periodLabel(range: DashboardRange) {
  if (range.preset === "today") return "오늘";
  if (range.preset === "7d") return "최근 7일";
  if (range.preset === "30d") return "최근 30일";
  const from = formatShortDate(range.from);
  const to = formatShortDate(range.to);
  return from === to ? from : `${from} ~ ${to}`;
}

function orderCountTitle(range: DashboardRange) {
  return `${periodLabel(range)} 주문 수`;
}

/** 직전 같은 길이 기간을 부르는 말: ["~보다" 앞말, "~와/과 같음" 앞말] */
const PREVIOUS_PERIOD_LABEL = {
  today: ["어제보다", "어제와"],
  "7d": ["직전 7일보다", "직전 7일과"],
  "30d": ["직전 30일보다", "직전 30일과"],
  custom: ["직전 같은 기간보다", "직전 같은 기간과"],
} as const;

function compareWithPrevious(
  range: DashboardRange,
  current: number,
  previous: number,
) {
  const [than, sameAs] = PREVIOUS_PERIOD_LABEL[range.preset];
  const diff = current - previous;
  if (diff === 0) return `${sameAs} 같음`;
  return `${than} ${formatNumber(Math.abs(diff))}건 ${diff > 0 ? "많음" : "적음"}`;
}

/** 카드 껍데기와 제목은 항상 그대로 두고, 값·보조 문구 자리만 상태(값/로딩/오류)에 따라 바꿈 */
function SummaryCard({
  title,
  value,
  sub,
}: {
  title: ReactNode;
  value: ReactNode;
  sub?: ReactNode;
}) {
  return (
    <Card size="default">
      <CardHeader>
        <CardDescription>{title}</CardDescription>
        <CardTitle className="text-2xl font-bold tabular-nums">
          {value}
        </CardTitle>
      </CardHeader>

      {sub && (
        <CardContent className="text-xs text-muted-foreground">{sub}</CardContent>
      )}
    </Card>
  );
}

// ---- 로딩·오류 자리 ----
// 값(text-2xl) 한 줄은 2rem(h-8), 보조 문구(text-xs) 한 줄은 1rem(h-4) 높이.
// 스켈레톤 막대도 같은 높이를 차지해서 로딩이 끝날 때 카드 크기가 변하지 않음.

function ValueSkeleton() {
  return (
    <span className="flex h-8 items-center">
      <Skeleton className="h-7 w-28" />
    </span>
  );
}

/** 보조 문구는 카드 4장 모두 한 줄이라 스켈레톤도 한 줄 */
function SubSkeleton() {
  return (
    <span className="flex h-4 items-center">
      <Skeleton className="h-3 w-40 max-w-full" />
    </span>
  );
}

/** 값 자리에만 오류 문구를 보여주고 카드 껍데기·제목은 유지함 */
function ValueError() {
  return (
    <span
      role="alert"
      className="block text-sm font-normal text-muted-foreground"
    >
      숫자를 불러오지 못했어요. 잠시 후 새로고침해 주세요.
    </span>
  );
}

function logError(label: string, error: unknown) {
  console.error(`관리자 요약 카드 조회 실패(${label}):`, error);
}

// ---- 값 자리별 비동기 컴포넌트 ----
// 값마다 따로 조회·실패 처리함. 한 값이 실패해도 다른 값은 그대로 보임.

async function MemberTotalValue() {
  try {
    return `${formatNumber(await getMemberTotal())}명`;
  } catch (error) {
    logError("전체 회원 수", error);
    return <ValueError />;
  }
}

async function NewMemberSub({ range }: { range: DashboardRange }) {
  try {
    const joined = await getNewMemberCount(range);
    return `${periodLabel(range)} 신규 가입 ${formatNumber(joined)}명`;
  } catch (error) {
    logError("신규 가입", error);
    return "신규 가입 수를 불러오지 못했어요.";
  }
}

async function ProductValue() {
  try {
    return `${formatNumber((await getProductSummary()).total)}개`;
  } catch (error) {
    logError("상품 수", error);
    return <ValueError />;
  }
}

/** 상품 수와 같은 조회(React cache로 한 번만 실행). 실패하면 값 자리 오류 문구로 충분해서 비워 둠 */
async function ProductSub() {
  try {
    const { onSale, soldOut, hidden } = await getProductSummary();
    return `판매중 ${formatNumber(onSale)} · 품절 ${formatNumber(soldOut)} · 숨김 ${formatNumber(hidden)}`;
  } catch {
    return null;
  }
}

async function OrderCountValue({ range }: { range: DashboardRange }) {
  try {
    return `${formatNumber((await getOrderCountSummary(range)).current)}건`;
  } catch (error) {
    logError("주문 수", error);
    return <ValueError />;
  }
}

/** 주문 수와 같은 조회(React cache로 한 번만 실행). 실패하면 비워 둠 */
async function OrderCountSub({ range }: { range: DashboardRange }) {
  try {
    const { current, previous } = await getOrderCountSummary(range);
    return `${compareWithPrevious(range, current, previous)} · 취소 주문 포함`;
  } catch {
    return null;
  }
}

async function RevenueValue({ range }: { range: DashboardRange }) {
  try {
    return `${formatNumber(await getRevenueTotal(range))}원`;
  } catch (error) {
    logError("매출 합계", error);
    return <ValueError />;
  }
}

/**
 * 요약 카드 4개. 전체 회원 수·상품은 기간과 무관한 현재 값, 신규 가입·주문 수·매출 합계는 선택 기간 값.
 *
 * Suspense 경계를 값 자리마다 따로 둠.
 * - 기간과 무관한 값(전체 회원 수, 상품 수와 판매중·품절·숨김)은 key 없는 경계라
 *   기간을 바꿔도 다시 마운트되지 않고, 라우터 전환 중에도 fallback으로 돌아가지 않아 이전 값이 그대로 보임.
 * - 기간에 따르는 값(신규 가입, 주문 수·비교 문구, 매출)은 key={기간} 경계라 기간이 바뀌면 스켈레톤을 보여줌.
 * - 제목은 조회가 필요 없어 기간이 바뀌는 즉시 바뀜. 매출 보조 문구(취소 주문 제외)는 기간과 무관한 고정 문구.
 * - 기간 날짜는 위 기간 필터에 이미 보여서 카드에는 넣지 않음.
 */
export function SummaryCards({ range }: { range: DashboardRange }) {
  const periodKey = `${range.from}~${range.to}`;

  return (
    <section aria-label="요약" className={GRID}>
      <SummaryCard
        title={TITLES.members}
        value={
          <Suspense fallback={<ValueSkeleton />}>
            <MemberTotalValue />
          </Suspense>
        }
        sub={
          <Suspense key={periodKey} fallback={<SubSkeleton />}>
            <NewMemberSub range={range} />
          </Suspense>
        }
      />

      <SummaryCard
        title={TITLES.products}
        value={
          <Suspense fallback={<ValueSkeleton />}>
            <ProductValue />
          </Suspense>
        }
        sub={
          <Suspense fallback={<SubSkeleton />}>
            <ProductSub />
          </Suspense>
        }
      />

      <SummaryCard
        title={orderCountTitle(range)}
        value={
          <Suspense key={periodKey} fallback={<ValueSkeleton />}>
            <OrderCountValue range={range} />
          </Suspense>
        }
        sub={
          <Suspense key={periodKey} fallback={<SubSkeleton />}>
            <OrderCountSub range={range} />
          </Suspense>
        }
      />

      <SummaryCard
        title={TITLES.revenue}
        value={
          <Suspense key={periodKey} fallback={<ValueSkeleton />}>
            <RevenueValue range={range} />
          </Suspense>
        }
        sub="취소 주문 제외"
      />
    </section>
  );
}

/**
 * 첫 진입 때 검색 파라미터를 읽기 전 보여줄 요약 카드 로딩 화면.
 * 값·보조 문구 자리는 SummaryCards의 fallback과 같은 막대 스켈레톤.
 * 기간을 아직 몰라서 주문 수 제목도 스켈레톤으로 둠. 보조 문구는 실제 카드처럼 모두 한 줄.
 */
export function SummaryCardsSkeleton() {
  return (
    <section aria-label="요약" aria-busy className={GRID}>
      <SummaryCard
        title={TITLES.members}
        value={<ValueSkeleton />}
        sub={<SubSkeleton />}
      />
      <SummaryCard
        title={TITLES.products}
        value={<ValueSkeleton />}
        sub={<SubSkeleton />}
      />
      <SummaryCard
        title={
          <span className="flex h-5 items-center">
            <Skeleton className="h-3.5 w-24" />
          </span>
        }
        value={<ValueSkeleton />}
        sub={<SubSkeleton />}
      />
      <SummaryCard
        title={TITLES.revenue}
        value={<ValueSkeleton />}
        sub={<SubSkeleton />}
      />
    </section>
  );
}
