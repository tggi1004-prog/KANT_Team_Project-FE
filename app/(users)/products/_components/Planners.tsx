"use client";
import dynamic from "next/dynamic";
import LoadingPage from "@/app/loading";
import {
  Activity,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Box, Armchair } from "lucide-react";
import type { Shelf } from "@/lib/dimensions";
import { plannerQuery, undoAutoCategory, type Planner } from "@/lib/planner";

const loading = () => (
  <div className="my-4 flex min-h-96 flex-col overflow-hidden rounded-[20px]">
    <LoadingPage />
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

export default function Planners({
  shelf,
  source,
  mode,
  auto,
  filters,
}: {
  shelf?: Shelf;
  source: string;
  mode?: Planner;
  auto?: string;
  filters: ReactNode;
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
  const [replaced, setReplaced] = useState<string>();
  const toast = !!replaced && replaced === auto;
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setReplaced(undefined), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function navigate(query: URLSearchParams, replace = false) {
    const { pathname, hash } = window.location;
    const href = pathname + (query.size ? "?" + query : "") + hash;
    start(() =>
      replace
        ? router.replace(href, { scroll: false })
        : router.push(href, { scroll: false }),
    );
  }
  function change(next?: Planner) {
    if (next === mode) return;
    const query = plannerQuery(window.location.search, next);
    setReplaced(
      next === "storage" ? query.get("auto") || undefined : undefined,
    );
    navigate(query);
  }

  return (
    <>
      <div className="flex flex-col gap-2 md:gap-3 lg:flex-row">
        <div className="min-w-0 flex-1">{filters}</div>
        <div className="grid shrink-0 grid-cols-2 gap-2 lg:flex">
          {modes.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              aria-controls="planner"
              aria-expanded={mode === id}
              data-planner-toggle
              onClick={() => change(mode === id ? undefined : id)}
              className="flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-primary bg-primary px-3 text-sm font-semibold whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary/90 aria-expanded:bg-card aria-expanded:text-primary lg:h-10 lg:px-4"
            >
              <Icon size={16} aria-hidden className="max-[360px]:hidden" />
              {label}
              <ChevronDown
                size={15}
                aria-hidden
                className={mode === id ? "rotate-180" : ""}
              />
            </button>
          ))}
        </div>
      </div>
      <section
        ref={panel}
        tabIndex={-1}
        hidden={!mode}
        aria-label="내 공간에 놓아보기"
        aria-busy={pending}
        className="scroll-mt-20 rounded-3xl bg-card px-3 pb-5 outline-none sm:px-6"
      >
        <div className="flex min-h-14 items-center justify-between">
          <h2 className="font-semibold text-primary">
            {modes.find(({ id }) => id === mode)?.label}
          </h2>
          <button
            type="button"
            aria-expanded
            aria-controls="planner"
            data-planner-toggle
            onClick={() => change()}
            className="flex min-h-11 cursor-pointer items-center gap-1 text-sm text-muted-foreground hover:text-primary"
          >
            접기 <ChevronDown size={16} className="rotate-180" />
          </button>
        </div>
        <div id="planner" key={visit} className="border-t pt-1">
          <PlannerTools mode={mode} source={source} shelf={shelf} />
        </div>
      </section>
      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-[100] flex justify-center px-5"
      >
        {toast && (
          <span className="pointer-events-auto flex items-center gap-1 rounded-2xl bg-foreground/95 py-1 pr-1 pl-5 text-sm font-medium text-card shadow-lg">
            수납 상품으로 바꿨어요 ·
            <button
              type="button"
              onClick={() => {
                setReplaced(undefined);
                navigate(undoAutoCategory(window.location.search), true);
              }}
              className="min-h-11 cursor-pointer rounded-xl px-3 font-semibold underline-offset-4 hover:underline"
            >
              되돌리기
            </button>
          </span>
        )}
      </div>
    </>
  );
}

function PlannerTools({
  mode,
  source,
  shelf,
}: {
  mode?: Planner;
  source: string;
  shelf?: Shelf;
}) {
  const [opened, setOpened] = useState<Planner[]>([]);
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
