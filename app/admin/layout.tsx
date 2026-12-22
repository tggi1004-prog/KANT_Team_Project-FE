import type { Metadata } from "next";
import Link from "next/link";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import styles from "./admin.module.css";

export const metadata: Metadata = {
  title: "관리자",
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <SidebarProvider className={`${styles.admin} flex-col [--header-height:3.5rem]`}>
      <header className="sticky top-0 z-20 flex h-(--header-height) w-full shrink-0 items-center gap-2 border-b bg-background px-4">
        <SidebarTrigger className="md:hidden" aria-label="관리자 메뉴 열기" />
        <Link href="/admin" className="font-title text-lg text-primary">
          방한칸 관리자
        </Link>

        <div className="ml-auto flex items-center gap-3 text-sm">
          {/* TODO: 관리자 이름·로그아웃 기능 - 인증 작업 완료 후 연결 */}
          <span className="text-muted-foreground">관리자님</span>
          <button
            type="button"
            disabled
            className="rounded-md px-2 py-1 text-muted-foreground disabled:cursor-not-allowed"
          >
            로그아웃
          </button>
        </div>
      </header>

      <div className="flex flex-1">
        <AdminSidebar />
        <SidebarInset className="min-w-0">{children}</SidebarInset>
      </div>
    </SidebarProvider>
  );
}
