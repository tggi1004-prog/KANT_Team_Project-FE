import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { plannerQuery } from "@/lib/planner";

function Illustration({ room }: { room: boolean }) {
  return (
    <svg
      viewBox="0 0 164 130"
      aria-hidden
      className="w-24 shrink-0 max-sm:self-end transition-transform group-hover:-translate-y-1 motion-reduce:transition-none lg:w-36"
    >
      <path d="M9 81 76 57l78 26-66 41Z" fill="#d2a678" opacity=".28" />
      <path d="M10 80V29L76 5v52Z" fill="#f1d9b9" />
      <path d="M76 5l77 25v52L76 57Z" fill="#fff8e9" />
      <path d="M10 80 76 57l77 25-66 37Z" fill="#e9c9a1" />
      {room ? (
        <g>
          <path
            d="M20 36 58 22v28L20 65Z"
            fill="#badad7"
            stroke="#fffaf1"
            strokeWidth="4"
          />
          <path d="M39 29v29m-19-8 38-14" stroke="#fffaf1" strokeWidth="2" />
          <path d="M32 82 82 61l44 15v12l-48 23-46-18Z" fill="#9a704f" />
          <path d="M81 62V42l45 15v20Z" fill="#ba9169" />
          <path d="M32 75 82 54l44 15v13l-48 23-46-18Z" fill="#faf6e8" />
          <path d="M32 75 63 62l46 16-31 15Z" fill="#88af9e" />
          <path d="M32 75 78 93v12L32 87Z" fill="#659383" />
          <path d="M78 93l31-15v12l-31 15Z" fill="#477761" />
          <path d="M73 61 85 56l28 10-11 6Z" fill="#edd9b9" />
        </g>
      ) : (
        <>
          {[0, 1].map((z) =>
            [0, 1, 2].map((i) => (
              <g
                key={i}
                transform={`translate(${16 + i * 24},${63 + i * 9 - z * 23})`}
              >
                <path d="M0 0 46-18l22 7L22 8Z" fill="#bfd6c7" />
                <path d="M22 8 68-11v20L22 29Z" fill="#659281" />
                <path d="M0 0 22 8v21L0 20Z" fill="#91b6a4" />
                <path
                  d="m7 9 8 3"
                  stroke="#38604f"
                  strokeLinecap="round"
                  strokeWidth="3"
                />
              </g>
            )),
          )}
        </>
      )}
    </svg>
  );
}
export default function PlannerPromo() {
  return (
    <section className="mt-9" aria-labelledby="planner-heading">
      <h2
        id="planner-heading"
        className="mb-4 font-title text-2xl text-primary"
      >
        내 공간에 놓아보기
      </h2>
      <div className="grid grid-cols-2 gap-3 sm:gap-5">
        {(["storage", "room"] as const).map((mode) => {
          const room = mode === "room";
          return (
            <Link
              key={mode}
              scroll={false}
              prefetch={false}
              href={"/products?" + plannerQuery("", mode)}
              className={
                "group flex min-h-36 flex-col-reverse items-start justify-between gap-2 rounded-3xl p-4 transition-colors focus-visible:ring-2 sm:flex-row sm:items-center sm:px-6 " +
                (room
                  ? "bg-muted hover:bg-accent/70"
                  : "bg-primary/8 hover:bg-primary/12")
              }
            >
              <div>
                <span className="inline-flex items-center gap-1 text-base font-bold break-keep sm:gap-2 text-primary sm:text-xl">
                  {room ? "방 꾸미기" : "수납 공간 채우기"}
                  <ArrowRight
                    size={16}
                    aria-hidden
                    className="shrink-0 max-[380px]:hidden"
                  />
                </span>
                <p className="mt-1 text-sm leading-relaxed break-keep text-muted-foreground">
                  {room
                    ? "가구를 사기 전에 미리 배치해보세요"
                    : "남는 공간에 수납함이 몇 개 들어갈까요?"}
                </p>
              </div>
              <Illustration room={room} />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
