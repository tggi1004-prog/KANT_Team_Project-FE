"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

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

export default function HeroSlider() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const many = SLIDES.length > 1;
  const onCopy = index === SLIDES.length;

  useEffect(() => {
    if (!playing || !many || onCopy) return;
    const timer = setTimeout(() => setIndex(index + 1), INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [index, playing, many, onCopy]);

  // 복사본까지 다 넘어가면 똑같이 생긴 진짜 첫 배너로 바꿔요. 멈춤을 눌러도 이 이동은 끝내요.
  useEffect(() => {
    if (!onCopy) return;
    const timer = setTimeout(() => setIndex(0), SLIDE_MS + 50);
    return () => clearTimeout(timer);
  }, [onCopy]);

  return (
    <section
      aria-label="배너"
      className="relative h-72 overflow-hidden rounded-xl bg-muted sm:h-96"
    >
      <div
        className="flex h-full transition-transform"
        style={{
          transform: `translateX(-${index * 100}%)`,
          // 0번은 복사본에서 바꿔치기할 때만 가므로 움직임 없이 옮겨요.
          transitionDuration: index === 0 ? "0ms" : `${SLIDE_MS}ms`,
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
