"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

// 배너 사진은 public/images/hero/ 에 넣고 여기에 추가해요.
// fit: "cover"는 꽉 채우고, "contain"은 글자가 잘리지 않게 전체를 보여 줘요. bg는 남는 여백 색이에요.
const SLIDES = [
  { src: "/images/hero/home.webp", alt: "아늑하게 꾸민 자취방", fit: "cover" },
  {
    src: "/images/hero/coupon.webp",
    alt: "깜짝 쿠폰 발급 안내",
    fit: "contain",
    bg: "#f8eae6",
  },
  {
    src: "/images/hero/christmas-sale.webp",
    alt: "크리스마스 빅세일 특가",
    fit: "contain",
    bg: "#fcfbf8",
  },
  {
    src: "/images/hero/kitchen-sale.webp",
    alt: "연말맞이 주방용품 반짝 세일",
    fit: "contain",
    bg: "#f5f3ee",
  },
  {
    src: "/images/hero/pet-sale.webp",
    alt: "실시간 인기템 반짝 세일",
    fit: "contain",
    bg: "#e5b8bd",
  },
];

const INTERVAL_MS = 4000;

export default function HeroSlider() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const many = SLIDES.length > 1;

  useEffect(() => {
    if (!playing || !many) return;
    const timer = setTimeout(
      () => setIndex((index + 1) % SLIDES.length),
      INTERVAL_MS,
    );
    return () => clearTimeout(timer);
  }, [index, playing, many]);

  return (
    <section
      aria-label="배너"
      className="relative h-72 overflow-hidden rounded-xl bg-muted sm:h-96"
    >
      <div
        className="flex h-full transition-transform duration-700"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {SLIDES.map((slide, i) => (
          <div
            key={slide.src}
            aria-hidden={i !== index}
            className="relative h-full w-full shrink-0"
            style={{ backgroundColor: slide.bg }}
          >
            <Image
              src={slide.src}
              alt={slide.alt}
              fill
              preload={i === 0}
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
            {index + 1} / {SLIDES.length}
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
