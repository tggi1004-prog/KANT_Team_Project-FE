"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";

// 배너 사진은 public/images/hero/ 에 넣고 여기에 추가해요.
// fit: "cover"는 꽉 채우고, "contain"은 글자가 잘리지 않게 전체를 보여 줘요. bg는 남는 여백 색이에요.
const SLIDES = [
  { src: "/images/hero/home.webp", alt: "아늑하게 꾸민 자취방", fit: "cover" },
  {
    src: "/images/hero/christmas-sale.webp",
    alt: "크리스마스 빅세일 특가",
    fit: "contain",
    bg: "#f9e5d1",
  },
  {
    src: "/images/hero/kitchen-sale.webp",
    alt: "연말맞이 주방용품 반짝 세일",
    fit: "contain",
    bg: "#f9e5d1",
  },
  {
    src: "/images/hero/pet-sale.webp",
    alt: "실시간 인기템 반짝 세일",
    fit: "contain",
    bg: "#f9e5d1",
  },
];

const INTERVAL_MS = 4000;
const SLIDE_MS = 700;

// 마지막 배너 뒤에 첫 배너의 복사본을 붙여, 처음으로 돌아갈 때도 앞으로 넘어가게 해요.
const TRACK = [...SLIDES, SLIDES[0]];

const ARROW_STYLE =
  "absolute top-1/2 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-card/85 text-foreground shadow-sm transition-colors hover:bg-card focus-visible:ring-2 focus-visible:ring-primary";

export default function HeroSlider() {
  const [{ index, animate }, setPosition] = useState({
    index: 0,
    animate: false,
  });
  const trackRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(true);
  const many = SLIDES.length > 1;
  const onCopy = index === SLIDES.length;

  // 첫 배너와 복사본은 똑같이 생겼으므로, 끝에서는 반대쪽으로 몰래 옮긴 뒤 한 칸 움직여요.
  function move(step: 1 | -1) {
    let from = index;
    if (step === 1 && onCopy) from = 0;
    if (step === -1 && index === 0) from = SLIDES.length;
    if (from !== index) {
      flushSync(() => setPosition({ index: from, animate: false }));
      trackRef.current?.getBoundingClientRect(); // 옮긴 위치를 브라우저에 먼저 반영해요.
    }
    setPosition({ index: from + step, animate: true });
  }

  useEffect(() => {
    if (!playing || !many || onCopy) return;
    const timer = setTimeout(
      () => setPosition({ index: index + 1, animate: true }),
      INTERVAL_MS,
    );
    return () => clearTimeout(timer);
  }, [index, playing, many, onCopy]);

  // 복사본까지 다 넘어가면 똑같이 생긴 진짜 첫 배너로 바꿔요. 멈춤을 눌러도 이 이동은 끝내요.
  useEffect(() => {
    if (!onCopy) return;
    const timer = setTimeout(
      () => setPosition({ index: 0, animate: false }),
      SLIDE_MS + 50,
    );
    return () => clearTimeout(timer);
  }, [onCopy]);

  return (
    <section
      aria-label="배너"
      className="relative h-72 overflow-hidden rounded-xl bg-muted sm:h-96"
    >
      <div
        ref={trackRef}
        className="flex h-full transition-transform"
        style={{
          transform: `translateX(-${index * 100}%)`,
          transitionDuration: animate ? `${SLIDE_MS}ms` : "0ms",
        }}
      >
        {TRACK.map((slide, i) => (
          <div
            key={i}
            aria-hidden={i !== index}
            className="relative h-full w-full shrink-0"
            style={{ backgroundColor: slide.bg }}
          >
            <Image
              src={slide.src}
              alt={slide.alt}
              fill
              preload={i === 0}
              // 복사본은 넘어오는 순간 비어 보이지 않게 미리 불러와요.
              loading={i === SLIDES.length ? "eager" : undefined}
              sizes="(min-width: 1152px) 1152px, 100vw"
              className={
                slide.fit === "contain" ? "object-contain" : "object-cover"
              }
            />
          </div>
        ))}
      </div>

      {many && (
        <>
          <button
            type="button"
            onClick={() => move(-1)}
            aria-label="이전 배너"
            className={`${ARROW_STYLE} left-3`}
          >
            <ChevronLeft size={24} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => move(1)}
            aria-label="다음 배너"
            className={`${ARROW_STYLE} right-3`}
          >
            <ChevronRight size={24} aria-hidden="true" />
          </button>
        </>
      )}

      {many && (
        <div className="absolute bottom-3 right-3 flex items-center gap-3 rounded-full bg-black/50 px-4 py-2 text-sm text-white">
          <span>
            {(index % SLIDES.length) + 1} / {SLIDES.length}
          </span>
          <button
            type="button"
            onClick={() => setPlaying(!playing)}
            aria-label={playing ? "슬라이드 멈춤" : "슬라이드 재생"}
            className="cursor-pointer"
          >
            {playing ? "⏸" : "▶"}
          </button>
        </div>
      )}
    </section>
  );
}
