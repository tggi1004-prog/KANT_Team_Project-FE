"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_BUDGET, parseBudget } from "@/lib/budget";

const BUDGET_STORAGE_KEY = "budget";

const listeners = new Set<() => void>();
// 저장소를 쓸 수 없는 브라우저에서도 화면을 떠나기 전까지는 입력한 값을 쓴다.
let unsaved: number | null = null;

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener); // 다른 탭에서 바꾼 예산도 반영
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function readBudget() {
  if (unsaved !== null) return unsaved;
  try {
    const saved = localStorage.getItem(BUDGET_STORAGE_KEY);
    return saved === null ? DEFAULT_BUDGET : parseBudget(saved);
  } catch {
    return DEFAULT_BUDGET;
  }
}

export function saveBudget(budget: number) {
  try {
    localStorage.setItem(BUDGET_STORAGE_KEY, String(budget));
    unsaved = null;
  } catch {
    unsaved = budget;
  }
  listeners.forEach((listener) => listener());
}

/** 이 브라우저에 저장한 예산. 홈, 상품 상세, 장바구니가 같은 값을 쓴다. 0이면 예산 없음 */
export function useBudget() {
  return useSyncExternalStore(subscribe, readBudget, () => DEFAULT_BUDGET);
}
