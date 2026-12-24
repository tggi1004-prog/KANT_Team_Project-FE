import { SmallScreenNotice } from "./_components/SmallScreenNotice";

/**
 * 가로가 1200px보다 좁으면 상품 관리 화면 대신 안내를 보여 준다.
 * 화면만 가리는 기능이다. 관리자인지는 proxy.ts와 requireAdmin()이 확인한다.
 * CSS로만 바꾸므로 창을 다시 넓히면 입력하던 내용이 그대로 돌아온다.
 */
export default function AdminProductsLayout({ children }: LayoutProps<"/admin/products">) {
  return (
    <>
      <div className="flex flex-1 min-[1200px]:hidden">
        <SmallScreenNotice />
      </div>
      <div className="hidden min-[1200px]:block">{children}</div>
    </>
  );
}
