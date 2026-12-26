import Link from "next/link";
import { MonitorIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** 작은 화면에서 상품 관리 화면 대신 보여 주는 안내 */
export function SmallScreenNotice() {
  return (
    <div className="flex min-h-96 flex-1 flex-col items-center justify-center gap-5 p-6 text-center">
      <MonitorIcon aria-hidden="true" strokeWidth={1.25} className="size-24 text-muted-foreground" />
      <p className="leading-7 break-keep">
        상품 관리 화면을 제대로 보려면
        <br />더 넓은 화면(1200px 이상)에서 접속해 주세요.
      </p>
      <Link href="/" className={cn(buttonVariants({ variant: "outline" }))}>
        쇼핑몰로 이동
      </Link>
    </div>
  );
}
