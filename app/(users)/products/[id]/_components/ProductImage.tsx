"use client";

import Image from "next/image";
import { useState } from "react";

// 상품 이미지 컴포넌트에서 전달받는 데이터 타입
type Props = {
  src: string | null;
  name: string;
};

export default function ProductImage({ src, name }: Props) {
  // 이미지 로딩 실패 여부 관리
  const [failed, setFailed] = useState(false);

  return (
    <div className="w-full">
      {/* 상품 대표 이미지 영역 */}
      <div className="relative grid aspect-square w-full place-items-center overflow-hidden rounded-xl border border-border bg-white">
        {/* 이미지 URL이 존재하고 로딩에 실패하지 않은 경우 */}
        {src && !failed ? (
          <Image
            src={src}
            alt={name}
            fill
            unoptimized
            sizes="(max-width: 768px) 100vw, 60vw"
            className="object-contain p-5"
            onError={() => setFailed(true)}
          />
        ) : (
          // 이미지 주소가 없거나 로딩에 실패한 경우 대체 문구 표시
          <div className="text-center text-muted-foreground">
            <p className="text-lg font-semibold">상품 이미지가 없습니다.</p>
          </div>
        )}
      </div>

      {/* 현재 DB에는 대표 이미지 한 개만 존재하므로
          추가 이미지 데이터 확보 후 썸네일 영역 연결 예정 */}
    </div>
  );
}
