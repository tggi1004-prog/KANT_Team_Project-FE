// A-10 상품 등록 (/admin/products/new)
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { UploadIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { listBrandNames } from "@/lib/admin/products";
import { cn } from "@/lib/utils";
import { ProductForm } from "../_components/ProductForm";

export default function NewProductPage() {
  return (
    <div className="flex flex-col gap-6 p-6">
      <Link href="/admin/products" className="w-fit text-sm text-muted-foreground hover:underline">
        ‹ 상품 목록
      </Link>
      <div className="flex max-w-3xl items-center justify-between">
        <h1 className="font-title text-2xl text-foreground">상품 등록</h1>
        <Link href="/admin/products/import" className={cn(buttonVariants({ variant: "outline" }))}>
          <UploadIcon data-icon="inline-start" />
          파일 업로드
        </Link>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full max-w-3xl" />}>
        <NewProduct />
      </Suspense>
    </div>
  );
}

async function NewProduct() {
  await connection();
  return <ProductForm brands={await listBrandNames()} />;
}
