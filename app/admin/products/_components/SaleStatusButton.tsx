"use client";

import { useLayoutEffect, useState, useTransition } from "react";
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
import { setSaleStatusAction } from "../actions";

type Props = { id: number; name: string; status: SaleStatus; packageCount: number };

/** A-11 판매중 ↔ 숨김. 버튼에는 누르면 일어날 일을 적는다. */
export function SaleStatusButton({ id, name, status, packageCount }: Props) {
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const onSale = status === "on_sale";
  const label = onSale ? "숨기기" : "판매중으로";

  // 다른 화면에 다녀와도 상태가 남아 있으므로, 화면을 떠날 때 창과 안내를 지운다.
  useLayoutEffect(
    () => () => {
      setConfirming(false);
      setMessage("");
    },
    [],
  );

  function change() {
    setConfirming(false);
    setMessage("");
    startTransition(async () => {
      try {
        const result = await setSaleStatusAction(id, onSale ? "hidden" : "on_sale");
        if (!result.ok) setMessage(result.message);
      } catch {
        setMessage("상태를 바꾸지 못했어요. 다시 시도해 주세요.");
      }
    });
  }

  return (
    <div>
      <Button
        variant="outline"
        size="sm"
        disabled={pending}
        className="min-w-24" // 글자가 바뀌어도 표의 칸 너비가 움직이지 않게 한다
        aria-label={`${name} ${label}`}
        onClick={() => (onSale && packageCount > 0 ? setConfirming(true) : change())}
      >
        {pending ? "바꾸는 중…" : label}
      </Button>
      {message && (
        <p role="alert" className="mt-1 text-xs text-destructive">
          {message}
        </p>
      )}

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>이 상품을 숨길까요?</AlertDialogTitle>
            <AlertDialogDescription>
              패키지 {packageCount}개에 들어 있어요. 숨기면 패키지에서 &quot;판매 중단&quot;으로
              표시되고 합계에서 빠져요.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction onClick={change}>숨기기</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
