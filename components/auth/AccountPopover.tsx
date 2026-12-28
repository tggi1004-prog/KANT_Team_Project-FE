"use client";

import { useState, type ReactNode } from "react";
import { UserRound } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

/** 좁은 화면에서 회원 메뉴를 사람 아이콘 안에 접어 둔다. */
export default function AccountPopover({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label="회원 메뉴 열기"
        className="grid size-11 cursor-pointer place-items-center rounded-lg transition-colors hover:bg-muted"
      >
        <UserRound size={22} aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-40 gap-0 p-1"
        // 헤더는 페이지를 옮겨도 남아 있으므로 링크를 누르면 직접 닫는다.
        onClick={(event) => {
          if ((event.target as Element).closest("a")) setOpen(false);
        }}
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}
