"use client";

import { useState } from "react";
import { Truck } from "lucide-react";

// 추천 영상 데이터 타입
import type { RecommendVideo } from "@/types/db";

// 추천 영상 표시 컴포넌트
import ProductVideo from "./ProductVideo";

// 상세 정보 탭에서 전달받는 데이터 타입
type Props = {
  description: string;
  videos: RecommendVideo[];
};

// 사용할 탭의 종류를 제한
type Tab = "detail" | "delivery";

export default function ProductDetailTabs({ description, videos }: Props) {
  // 최초 화면에서는 상세 정보 탭을 선택
  const [activeTab, setActiveTab] = useState<Tab>("detail");

  // 주소가 입력된 추천 영상만 사용
  const validVideos = videos.filter((video) => video.url?.trim());

  // 탭별 이름과 구분값 정의
  const tabs: { id: Tab; label: string }[] = [
    { id: "detail", label: "상세 정보" },
    { id: "delivery", label: "배송 안내" },
  ];

  return (
    <div>
      {/* 상세 정보 및 배송 안내 탭 */}
      <div className="flex gap-10 border-b border-border">
        {tabs.map((tab) => (
          <button key={tab.id} type="button" onClick={() => setActiveTab(tab.id)}
            aria-pressed={activeTab === tab.id}
            className={`cursor-pointer border-b-2 px-2 pb-4 font-semibold transition-colors ${
              activeTab === tab.id
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* 선택한 탭의 내용 표시 */}
      <div className="mt-6 rounded-xl border border-border bg-card p-6 md:p-10">
        {activeTab === "detail" ? (
          <div>
            {/* 추천 영상이 있으면 영상 컴포넌트 표시 */}
            {validVideos.length > 0 ? (
              <ProductVideo videos={validVideos} description={description} />
            ) : (
              // 추천 영상이 없으면 상품 설명 표시
              <div>
                <h2 className="mb-5 font-title text-2xl font-bold">상품 상세 정보</h2>
                <p className="whitespace-pre-line leading-8 text-foreground">
                  {description.trim() || "등록된 상품 설명이 없습니다."}
                </p>
              </div>
            )}
          </div>
        ) : (
          // 배송 안내 탭 선택 시 배송비 정보 표시
          <div className="flex items-center gap-5">
            {/* 배송 안내 아이콘 */}
            <div className="rounded-full bg-muted p-4 text-primary">
              <Truck size={32} />
            </div>
            <div>
              <h2 className="font-title text-xl font-bold">배송 안내</h2>
              {/* 현재 DB에 배송비 데이터가 없어 시연용 무료 배송 적용 */}
              <p className="mt-3 font-semibold text-primary">무료 배송</p>
              <p className="mt-1 text-sm text-muted-foreground">
                별도의 배송비가 부과되지 않습니다.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
