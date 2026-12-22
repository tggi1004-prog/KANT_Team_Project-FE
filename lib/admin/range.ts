import "server-only";
import { connection } from "next/server";

// 관리자 대시보드 기간(URL 검색 파라미터 → 한국 시간 기준 시작일·종료일).
// 대시보드 쿼리(lib/admin/*.ts)는 모두 이 기간을 같은 조건으로 쓴다($1 = 시작일, $2 = 종료일, 둘 다 포함):
//     o.created_at >= ($1::date)::timestamp at time zone 'Asia/Seoul'      -- 시작일 00:00 KST
//     o.created_at <  ($2::date + 1)::timestamp at time zone 'Asia/Seoul'  -- 종료일 다음날 00:00 KST

const MAX_RANGE_DAYS = 366;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// ---- 기간 ----

export type RangePreset = "today" | "7d" | "30d" | "custom";

export type DashboardRange = {
  preset: RangePreset;
  /** 시작일(포함), YYYY-MM-DD */
  from: string;
  /** 종료일(포함), YYYY-MM-DD */
  to: string;
  /** 한국 시간 오늘, YYYY-MM-DD */
  today: string;
};

type SearchParams = { [key: string]: string | string[] | undefined };

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function toUtcDate(date: string) {
  return new Date(`${date}T00:00:00Z`);
}

function isValidDate(date: string | undefined): date is string {
  if (!date || !DATE_PATTERN.test(date)) return false;
  const parsed = toUtcDate(date);
  return (
    !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(date)
  );
}

/** YYYY-MM-DD에 days일을 더한 날짜 */
function addDays(date: string, days: number) {
  const parsed = toUtcDate(date);
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}

function daysBetween(from: string, to: string) {
  return Math.round(
    (toUtcDate(to).getTime() - toUtcDate(from).getTime()) / 86_400_000,
  );
}

function todayInSeoul() {
  // en-CA 형식이 YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/**
 * URL 검색 파라미터를 기간으로 바꾼다.
 * - ?range=today | 7d | 30d
 * - ?from=YYYY-MM-DD&to=YYYY-MM-DD (직접 고른 기간, 최대 366일)
 * - 값이 없거나 잘못되면 최근 7일
 */
export async function resolveDashboardRange(
  params: SearchParams,
): Promise<DashboardRange> {
  await connection();
  const today = todayInSeoul();

  let from = first(params.from);
  let to = first(params.to);
  if (isValidDate(from) && isValidDate(to)) {
    if (from > to) [from, to] = [to, from];
    if (daysBetween(from, to) >= MAX_RANGE_DAYS)
      from = addDays(to, -(MAX_RANGE_DAYS - 1));
    return { preset: "custom", from, to, today };
  }

  const preset = first(params.range);
  if (preset === "today") return { preset, from: today, to: today, today };
  if (preset === "30d")
    return { preset, from: addDays(today, -29), to: today, today };
  return { preset: "7d", from: addDays(today, -6), to: today, today };
}

/** 선택 기간 바로 앞의 같은 길이 기간(오늘이면 어제, 최근 7일이면 그 앞 7일) */
export function getPreviousPeriod(range: DashboardRange): {
  from: string;
  to: string;
} {
  const length = daysBetween(range.from, range.to) + 1;
  return { from: addDays(range.from, -length), to: addDays(range.from, -1) };
}
