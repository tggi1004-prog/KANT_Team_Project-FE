"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { SaleStatus } from "@/types/db";
import { deleteProductAction, setSaleStatusAction } from "../actions";

type Props = { id: number; name: string; status: SaleStatus; packageCount: number };

const FAILED = "처리하지 못했어요. 잠시 후 다시 시도해 주세요.";

/** A-10 상품 삭제. 패키지에 담긴 상품은 삭제 대신 숨기기를 안내한다. */
export function DeleteProductButton({ id, name, status, packageCount }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [blockedReason, setBlockedReason] = useState(
    packageCount > 0 ? `패키지 ${packageCount}개에 들어 있는 상품이에요.` : "",
  );
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function remove() {
    setMessage("");
    startTransition(async () => {
      try {
        const result = await deleteProductAction(id);
        // 삭제되면 목록으로 이동하므로 결과가 없다.
        if (!result) return;
        if (result === "in_package") setBlockedReason("패키지에 들어 있는 상품이에요.");
        else if (result === "in_use") setBlockedReason("고객이 찜했거나 다른 곳에서 쓰는 상품이에요.");
        else setMessage(result === "not_found" ? "이미 삭제된 상품이에요." : FAILED);
      } catch {
        setMessage(FAILED);
      }
    });
  }

  function hide() {
    setMessage("");
    startTransition(async () => {
      try {
        const result = await setSaleStatusAction(id, "hidden");
        if (result.ok) router.push("/admin/products");
        else setMessage(result.message);
      } catch {
        setMessage(FAILED);
      }
    });
  }

  const hidden = status === "hidden";
  return (
    <>
      <Button
        type="button"
        variant="destructive"
        onClick={() => {
          setMessage("");
          setOpen(true);
        }}
      >
        상품 삭제
      </Button>

      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {blockedReason ? "삭제할 수 없어요" : `"${name}"을(를) 삭제할까요?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {!blockedReason
                ? "삭제하면 되돌릴 수 없어요. 지난 주문 기록은 남아요."
                : hidden
                  ? `${blockedReason} 이미 숨긴 상품이라 고객 상품 목록에는 나오지 않아요.`
                  : `${blockedReason} 대신 숨기면 고객 상품 목록에서 사라져요.`}
            </AlertDialogDescription>
            <p role="alert" className="text-sm text-destructive empty:hidden">
              {message}
            </p>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{blockedReason && hidden ? "닫기" : "취소"}</AlertDialogCancel>
            {!blockedReason ? (
              <AlertDialogAction variant="destructive" disabled={pending} onClick={remove}>
                {pending ? "삭제 중…" : "삭제"}
              </AlertDialogAction>
            ) : (
              !hidden && (
                <AlertDialogAction disabled={pending} onClick={hide}>
                  {pending ? "숨기는 중…" : "숨기기"}
                </AlertDialogAction>
              )
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
