import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/(users)/login/action";
import { getCurrentUser } from "@/lib/auth";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import styles from "./admin.module.css";

export const metadata: Metadata = {
  title: "관리자",
};

async function AdminName() {
  await io();
  const member = await getCurrentUser();
  return member?.role === "admin" && member.nickname ? `${member.nickname} 님` : "관리자님";
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <SidebarProvider className={`${styles.admin} flex-col [--header-height:3.5rem]`}>
      <header className="sticky top-0 z-20 flex h-(--header-height) w-full shrink-0 items-center gap-2 border-b bg-background px-4">
        <SidebarTrigger className="md:hidden" aria-label="관리자 메뉴 열기" />
        <Link href="/admin" className="font-title text-lg text-primary">
          방한칸 관리자
        </Link>

        <div className="ml-auto flex items-center gap-3 text-sm">
          <span className="text-muted-foreground">
            <Suspense fallback="관리자님">
              <AdminName />
            </Suspense>
          </span>
          <form action={logout}>
            <button
              type="submit"
              className="cursor-pointer rounded-md px-2 py-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              로그아웃
            </button>
          </form>
        </div>
      </header>

      <div className="flex flex-1">
        <AdminSidebar />
        <SidebarInset className="min-w-0">{children}</SidebarInset>
      </div>
    </SidebarProvider>
  );
}
