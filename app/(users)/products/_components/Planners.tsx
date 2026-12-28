"use client";
import dynamic from "next/dynamic";
import {
  Activity,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Box, Armchair } from "lucide-react";
import type { Shelf } from "@/lib/dimensions";

const loading = () => (
  <div
    role="status"
    className="min-h-96 my-4 rounded-[20px] bg-primary/5 motion-safe:animate-pulse"
  >
    <span className="sr-only">배치 도구를 불러오는 중…</span>
  </div>
);
const StoragePlanner = dynamic(() => import("./StoragePlanner"), {
  loading,
  ssr: false,
});

const RoomPlanner = dynamic(
  () => import("../../room/_components/RoomPlanner"),
  { loading, ssr: false },
);

const modes = [
  { id: "storage", label: "수납 공간 채우기", Icon: Box },
  { id: "room", label: "방 꾸미기", Icon: Armchair },
] as const;
type Mode = (typeof modes)[number]["id"];

export default function Planners({
  shelf,
  source,
  mode,
}: {
  shelf?: Shelf;
  source: string;
  mode?: Mode;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const panel = useRef<HTMLElement>(null);
  const initial = useRef(mode);
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => () => setVisit((n) => n + 1), []);

  useEffect(() => {
    if (!initial.current || !mode) return;
    let frame = 0;
    const align = () => {
      initial.current = undefined;
      const el = panel.current;
      if (!el) return;
      el.focus({ preventScroll: true });
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const navigation = performance.getEntriesByType("navigation")[0] as
        PerformanceNavigationTiming | undefined;
      el.scrollIntoView({
        block: "start",
        behavior:
          reduced || navigation?.type === "reload" ? "instant" : "smooth",
      });
    };
    function ready() {
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(align);
      });
    }
    if (document.readyState === "complete") ready();
    else window.addEventListener("load", ready, { once: true });
    return () => {
      window.removeEventListener("load", ready);
      cancelAnimationFrame(frame);
    };
  }, [mode]);
  function change(next?: Mode) {
    if (next === mode) return;
    const url = new URL(window.location.href);
    if (next) url.searchParams.set("planner", next);
    else url.searchParams.delete("planner");
    start(() =>
      router.push(url.pathname + url.search + url.hash, { scroll: false }),
    );
  }

  return (
    <section
      ref={panel}
      tabIndex={-1}
      aria-label="내 공간에 놓아보기"
      aria-busy={pending}
      className={
        "mb-6 scroll-mt-20 rounded-3xl outline-none " +
        (mode ? "bg-card px-3 pb-5 sm:px-6" : "bg-primary/7")
      }
    >
      <div
        className={
          mode
            ? "flex items-center gap-4 sm:gap-8"
            : "grid grid-cols-2 p-1.5 gap-1"
        }
      >
        {modes.map(({ id, label, Icon }) => (
          <button
            key={id}
            aria-controls="planner"
            aria-pressed={mode === id}
            data-planner-toggle
            onClick={() => change(id)}
            className={
              "flex cursor-pointer items-center justify-center gap-1.5 text-sm font-semibold sm:text-base max-[360px]:[&>svg]:hidden " +
              (mode
                ? "min-h-14 border-b-2 border-transparent text-muted-foreground aria-pressed:border-primary aria-pressed:text-primary"
                : "min-h-11 rounded-full text-primary hover:bg-card")
            }
          >
            <Icon size={17} aria-hidden />
            {label}
          </button>
        ))}
        {mode && (
          <button
            aria-expanded
            aria-controls="planner"
            data-planner-toggle
            onClick={() => change()}
            className="ml-auto min-h-11 flex items-center gap-1 text-sm text-muted-foreground cursor-pointer hover:text-primary"
          >
            접기 <ChevronDown size={16} className="rotate-180" />
          </button>
        )}
      </div>
      <div id="planner" key={visit} hidden={!mode} className="border-t pt-1">
        <PlannerTools mode={mode} source={source} shelf={shelf} />
      </div>
    </section>
  );
}

function PlannerTools({
  mode,
  source,
  shelf,
}: {
  mode?: Mode;
  source: string;
  shelf?: Shelf;
}) {
  const [opened, setOpened] = useState<Mode[]>([]);
  if (mode && !opened.includes(mode)) setOpened([...opened, mode]);
  return (
    <>
      {opened.includes("storage") && (
        <Activity mode={mode === "storage" ? "visible" : "hidden"}>
          <StoragePlanner shelf={shelf} source={source} />
        </Activity>
      )}
      {opened.includes("room") && (
        <Activity mode={mode === "room" ? "visible" : "hidden"}>
          <RoomPlanner source={source} />
        </Activity>
      )}
    </>
  );
}
