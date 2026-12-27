import BudgetSheet from "@/components/budget/BudgetSheet";

// 꿀템 목록과 상세 화면 아래에 예산 막대를 붙입니다.
export default function ProductsLayout({ children }: LayoutProps<"/products">) {
  return (
    <>
      {children}
      <BudgetSheet />
    </>
  );
}
