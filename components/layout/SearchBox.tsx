"use client";

import BhButton from "@/components/ui/common/BhButton";
import Form from "next/form";
import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

export default function SearchBox({
  defaultValue = "",
  baseHref,
  locationKey,
}: {
  defaultValue?: string;
  baseHref?: string;
  locationKey?: string;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<number>(undefined);
  const composing = useRef(false);
  const [pending, start] = useTransition();
  const [draft, setDraft] = useState(defaultValue);
  const [previous, setPrevious] = useState(locationKey);
  if (previous !== locationKey) {
    setPrevious(locationKey);
    setDraft(defaultValue);
  }

  function cancel() {
    window.clearTimeout(timer.current);
  }
  useEffect(() => {
    function navigate(e: Event) {
      if (
        e.target instanceof Element &&
        e.target.closest("a,select,[data-planner-toggle]")
      )
        cancel();
    }
    window.addEventListener("popstate", cancel);
    document.addEventListener("click", navigate, true);
    document.addEventListener("change", navigate, true);
    document.addEventListener("submit", cancel, true);
    return () => {
      cancel();
      window.removeEventListener("popstate", cancel);
      document.removeEventListener("click", navigate, true);
      document.removeEventListener("change", navigate, true);
      document.removeEventListener("submit", cancel, true);
    };
  }, [locationKey]);

  function search(value: string) {
    cancel();
    const term = value.trim();
    if (!baseHref || term === defaultValue || pending) return;
    const url = new URL(baseHref, window.location.origin);
    if (term) url.searchParams.set("q", term);
    start(() => router.push(url.pathname + url.search, { scroll: false }));
  }
  function edit(value: string) {
    cancel();
    setDraft(value);
    if (value || !defaultValue || composing.current) return;
    const from = window.location.href;
    timer.current = window.setTimeout(() => {
      if (
        !composing.current &&
        input.current?.value === "" &&
        window.location.href === from
      )
        search("");
    }, 300);
  }

  return (
    <Form
      action="/products"
      className="relative flex w-full"
      onSubmit={(e) => {
        if (!baseHref) return;
        e.preventDefault();
        if (!composing.current) search(draft);
      }}
    >
      <div className="relative min-w-0 flex-1">
        <input
          ref={input}
          type="search"
          name="q"
          value={draft}
          maxLength={50}
          aria-label="꿀템 검색어"
          placeholder="꿀템 이름을 검색해 보세요"
          onChange={(e) => edit(e.target.value)}
          onCompositionStart={() => {
            cancel();
            composing.current = true;
          }}
          onCompositionEnd={(e) => {
            composing.current = false;
            edit(e.currentTarget.value);
          }}
          className={
            "h-11 w-full rounded-full border border-input bg-card pl-5 pr-20 text-base sm:text-sm " +
            (baseHref
              ? "pr-28! [&::-webkit-search-cancel-button]:appearance-none"
              : "")
          }
        />
        {baseHref && draft && (
          <button
            type="button"
            aria-label="검색어 지우기"
            onClick={() => {
              composing.current = false;
              setDraft("");
              search("");
              input.current?.focus();
            }}
            className="group absolute inset-y-0 right-17 grid size-11 cursor-pointer place-items-center rounded-lg"
          >
            <span className="grid size-5 place-items-center rounded-full bg-primary/10 text-primary transition-colors group-hover:bg-primary/20 group-focus-visible:ring-2 group-focus-visible:ring-ring">
              <X size={13} strokeWidth={2.2} />
            </span>
          </button>
        )}
      </div>
      <BhButton
        type="submit"
        disabled={pending}
        className="absolute right-0 h-11! cursor-pointer rounded-full! px-5!"
      >
        {pending ? "검색 중" : "검색"}
      </BhButton>
    </Form>
  );
}
