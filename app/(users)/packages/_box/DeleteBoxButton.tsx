"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { cn } from "cn";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useBox } from "./BoxContext";
import { BoxButton } from "./ui";

export function DeleteBoxButton({
  id,
  name,
  className,
}: {
  id: string;
  name: string;
  className?: string;
}) {
  const router = useRouter();
  const { actions, paths } = useBox();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const confirm = () =>
    startTransition(async () => {
      setError(null);
      const result = await actions.remove(id);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setOpen(false);
      router.replace(paths.list);
      router.refresh();
    });

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          <BoxButton tone="danger" className={cn("h-10 px-5", className)} />
        }
      >
        <Trash2 />
        삭제하기
      </AlertDialogTrigger>
      <AlertDialogContent className="gap-7 rounded-[2rem] p-8">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-title text-xl">
            🚨 이 패키지를 삭제할까요?
          </AlertDialogTitle>
          <AlertDialogDescription className="leading-relaxed">
            「{name}」을(를) 삭제하면 공유한 링크로도 더 이상 볼 수 없고 받은
            좋아요도 사라져요. 되돌릴 수 없어요.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel className="h-11 rounded-full px-6 font-bold">
            그대로 둘게요
          </AlertDialogCancel>
          <BoxButton
            className="bg-destructive text-white hover:bg-destructive/90"
            onClick={confirm}
            aria-busy={pending}
            disabled={pending}
          >
            {pending ? "버리는 중…" : "버리기"}
          </BoxButton>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
