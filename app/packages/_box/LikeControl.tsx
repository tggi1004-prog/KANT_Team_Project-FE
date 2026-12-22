"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import type { PackageView } from "@/types/package";
import { useBox } from "./BoxContext";
import type { Viewer } from "./model";
import { LikeButton } from "./ui";

export function LikeControl({ pkg, viewer, compact = false }: { pkg: PackageView; viewer: Viewer; compact?: boolean }) {
  const router = useRouter();
  const { actions } = useBox();
  const [askLogin, setAskLogin] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [state, setOptimistic] = useOptimistic(
    { liked: pkg.likedByMe, count: pkg.likeCount },
    (_prev, next: { liked: boolean; count: number }) => next,
  );

  const toggle = () => {
    if (pending) return;
    if (!viewer) {
      setAskLogin(true);
      return;
    }
    const liked = !state.liked;
    setError(null);
    startTransition(async () => {
      setOptimistic({ liked, count: state.count + (liked ? 1 : -1) });
      const result = await actions.setLike(pkg.id, liked);
      if (!result.ok) {
        if (result.code === "unauthenticated") setAskLogin(true);
        else setError(result.message);
      }
      router.refresh();
    });
  };

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {askLogin && (
        <span role="status" className="text-xs font-semibold text-muted-foreground">
          <Link href="/login" className="text-secondary underline underline-offset-2">
            로그인
          </Link>
          하면 좋아요를 누를 수 있어요
        </span>
      )}
      {error && (
        <span role="alert" className="text-xs text-destructive">
          {error}
        </span>
      )}
      <LikeButton compact={compact} count={state.count} liked={state.liked} pending={pending} onToggle={toggle} />
    </span>
  );
}
