import { Suspense } from "react";
import { getPackage, getPackageViewer, listPackageProducts } from "@/lib/package-queries";
import { MissingBox } from "../../_box/DetailView";
import { BoxFallback, BoxMain } from "../../_box/Fallback";
import { NotMine } from "../../_box/NotMine";
import { PackView } from "../../_box/PackView";

export const metadata = { title: "패키지 수정하기" };

async function Edit({ params }: { params: PageProps<"/packages/[id]/edit">["params"] }) {
  const { id } = await params;
  const viewer = await getPackageViewer();
  const [pkg, products] = await Promise.all([getPackage(id, viewer?.id ?? null), listPackageProducts()]);
  if (!pkg) return <MissingBox />;
  if (!pkg.isMine) return <NotMine id={pkg.id} loggedIn={viewer !== null} />;
  return <PackView key={pkg.id} products={products} viewer={viewer} editing={pkg} />;
}

export default function EditPackagePage({ params }: PageProps<"/packages/[id]/edit">) {
  return (
    <BoxMain>
      <Suspense fallback={<BoxFallback />}>
        <Edit params={params} />
      </Suspense>
    </BoxMain>
  );
}
