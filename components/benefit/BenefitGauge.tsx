import { Check } from "lucide-react";
import { getBenefitStatus } from "@/lib/benefit";
import { formatPrice } from "@/lib/format";
import styles from "./BenefitSheet.module.css";

// 바텀시트와 장바구니 주문 요약이 함께 쓰는 혜택 줄자 조각

export const goalText = (goal: number) => `${goal / 10000}만 원`;

export type Gauge = ReturnType<typeof getBenefitStatus> & {
  total: number;
  celebrating: boolean;
};

export function getHeadline({ total, reached, next, celebrating }: Gauge) {
  if (celebrating && reached)
    return `${formatPrice(reached.discount)} 할인 혜택이 열렸어요!`;
  if (!next) return "모든 혜택을 열었어요!";
  if (total === 0) return `${goalText(next.goal)} 담으면 첫 혜택이 열려요`;

  const left = formatPrice(next.goal - total);
  return reached
    ? `${left} 더 담으면 ${formatPrice(next.discount)} 할인`
    : `${left} 더 담으면 첫 혜택이 열려요`;
}

// 진행 상황은 옆에 글자로도 나오므로 화면 읽기 프로그램에서는 건너뜁니다.
export function Ruler({
  percent,
  celebrating,
  className,
}: Gauge & { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`block overflow-hidden rounded-sm ring-1 ring-input ${styles.track} ${className}`}
    >
      <span
        className={`block h-full ${styles.tape}`}
        style={{ width: `${celebrating ? 100 : percent}%` }}
      />
    </span>
  );
}

export function GaugeCaption({ total, reached, next }: Gauge) {
  return (
    <span className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 text-sm">
      {reached ? (
        <span className="flex items-center gap-1 font-bold text-primary">
          <Check size={16} aria-hidden="true" />
          {formatPrice(reached.discount)} 할인 혜택 달성
        </span>
      ) : (
        <span className="text-muted-foreground">
          {next && `첫 혜택 ${formatPrice(next.discount)} 할인`}
        </span>
      )}
      <span className="text-muted-foreground">
        <span className="font-bold text-foreground">{formatPrice(total)}</span>
        {next && ` / ${goalText(next.goal)}`}
      </span>
    </span>
  );
}

/** 장바구니 주문 요약에 넣는 혜택 줄자 */
export default function BenefitGauge({ total }: { total: number }) {
  const gauge = { ...getBenefitStatus(total), total, celebrating: false };

  return (
    <div className="rounded-lg border border-border bg-muted/20 p-3">
      <p role="status" className="text-sm font-bold break-keep">
        {getHeadline(gauge)}
      </p>
      <Ruler {...gauge} className="mt-2 h-5" />
      <GaugeCaption {...gauge} />
    </div>
  );
}
