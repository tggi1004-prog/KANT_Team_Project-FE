"use client";

import { useState, useLayoutEffect } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import LoadingPage from "@/app/loading";

const RoomPlanner = dynamic(() => import("./_components/RoomPlanner"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-96 flex-col overflow-hidden rounded-[20px]">
      <LoadingPage />
      <span className="sr-only">방을 불러오는 중…</span>
    </div>
  ),
});

export default function RoomPage() {
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => () => setVisit((n) => n + 1), []);
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
      <Link
        className="mb-4 min-h-11 inline-flex items-center gap-2 text-sm text-primary"
        href="/products"
      >
        <ArrowLeft size={15} />
        꿀템 목록
      </Link>
      <div className="rounded-3xl bg-card px-3 py-5 sm:p-6">
        <h1 className="font-title text-xl text-primary">방 꾸미기</h1>
        <RoomPlanner key={visit} />
      </div>
    </main>
  );
}
