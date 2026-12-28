import BenefitSheet from "@/components/benefit/BenefitSheet";

// 상품 상세 화면 아래에 혜택 줄자를 붙입니다. 상품을 담으면 바로 줄자가 움직입니다.
export default function ProductDetailLayout({
  children,
}: LayoutProps<"/products/[id]">) {
  return (
    <>
      {children}
      <BenefitSheet />
    </>
  );
}
