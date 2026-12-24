import Header from "@/components/layout/Header";

export default function UserLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Header />
      {children}
    </>
  );
}
