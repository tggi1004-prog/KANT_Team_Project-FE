import { Suspense } from "react";
import { getPackageViewer, listPackageProducts } from "@/lib/package-queries";
import { BoxFallback, BoxMain } from "../_box/Fallback";
import { PackView } from "../_box/PackView";

export const metadata = { title: "새 상자 싸기" };

async function Create() {
  const [viewer, products] = await Promise.all([getPackageViewer(), listPackageProducts()]);
  return <PackView products={products} viewer={viewer} />;
}

export default function NewPackagePage() {
  return (
    <BoxMain>
      <Suspense fallback={<BoxFallback />}>
        <Create />
      </Suspense>
    </BoxMain>
  );
}
