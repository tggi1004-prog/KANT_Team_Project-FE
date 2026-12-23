"use client";

import { ChevronDown, Lightbulb } from "lucide-react";
import { cn } from "cn";

const NAME_EXAMPLES = [
  {
    kind: "공간 중심",
    name: "첫 자취 주방 필수템",
    hint: "처음 주방을 갖출 때 필요한 물건을 두루 소개해요.",
  },
  {
    kind: "문제 해결 중심",
    name: "좁은 주방 수납 해결사",
    hint: "조리대 공간을 확보하는 데 도움이 되는 물건을 모아요.",
  },
  {
    kind: "라이프스타일 중심",
    name: "요리 안 하는 자취생의 주방",
    hint: "배달이나 간편식을 즐기는 사람에게 필요한 최소한의 도구를 추천해요.",
  },
  {
    kind: "개인 추천 중심",
    name: "김칸트가 써보고 추천하는 주방 꿀템",
    hint: "직접 써보고 만족한 물건과 그 이유를 소개해요.",
  },
];

export function NameExamples({ current, onPick }: { current: string; onPick: (name: string) => void }) {
  return (
    <details className="group @container rounded-[1.5rem] bg-muted/60">
      <summary className="flex h-11 cursor-pointer list-none items-center gap-2 rounded-full px-4 text-sm font-semibold text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 [&::-webkit-details-marker]:hidden">
        <Lightbulb className="size-4 text-[#b97f45]" />
        이름이 떠오르지 않나요?
        <ChevronDown className="ml-auto size-4 transition-transform group-open:rotate-180" />
      </summary>
      <div className="space-y-3 px-3 pb-3">
        <p className="px-1 text-xs text-muted-foreground">고르면 이름 칸에 채워져요. 내 패키지에 맞게 고쳐 쓰세요.</p>
        <ul className="grid gap-2.5 @md:grid-cols-2">
          {NAME_EXAMPLES.map((example) => (
            <li key={example.name}>
              <button
                type="button"
                onClick={() => onPick(example.name)}
                className={cn(
                  "flex h-full w-full flex-col items-start gap-1.5 rounded-[1.25rem] bg-card px-4 py-3.5 text-left outline-none transition-shadow focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring/50",
                  current.trim() === example.name
                    ? "ring-2 ring-[#b97f45]"
                    : "ring-1 ring-border hover:ring-2 hover:ring-[#b97f45]/50",
                )}
              >
                <span className="rounded-full bg-[#b97f45]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#8a5a2b]">
                  {example.kind}
                </span>
                <span className="text-sm font-bold leading-snug">{example.name}</span>
                <span className="text-xs leading-relaxed text-muted-foreground">{example.hint}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}
