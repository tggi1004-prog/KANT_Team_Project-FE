// A-10 상품 수정·삭제 (/admin/products/1/edit)
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminProduct, listBrandNames } from "@/lib/admin/products";
import { ProductForm } from "../../_components/ProductForm";

type Props = PageProps<"/admin/products/[id]/edit">;

export default function EditProductPage({ params }: Props) {
  return (
    <div className="flex flex-col gap-6 p-6">
      <Link href="/admin/products" className="w-fit text-sm text-muted-foreground hover:underline">
        ‹ 상품 목록
      </Link>
      <h1 className="font-title text-2xl text-foreground">상품 수정</h1>
      <Suspense fallback={<Skeleton className="h-96 w-full max-w-3xl" />}>
        <EditProduct params={params} />
      </Suspense>
    </div>
  );
}

async function EditProduct({ params }: Pick<Props, "params">) {
  const { id } = await params;
  // 숫자가 아니거나 너무 큰 번호는 DB 오류가 나므로 미리 거른다.
  if (!/^\d{1,15}$/.test(id)) notFound();
  const [product, brands] = await Promise.all([getAdminProduct(Number(id)), listBrandNames()]);
  if (!product) notFound();
  return <ProductForm product={product} brands={brands} />;
}
