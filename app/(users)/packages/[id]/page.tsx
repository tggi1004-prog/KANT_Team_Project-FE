import { Suspense } from "react";
import { getPackage, getPackageViewer } from "@/lib/package-queries";
import { DetailView, MissingBox } from "../_box/DetailView";
import { BoxFallback, BoxMain } from "../_box/Fallback";

export const metadata = { title: "추천 패키지" };

async function Detail({ params }: { params: PageProps<"/packages/[id]">["params"] }) {
  const { id } = await params;
  const viewer = await getPackageViewer();
  const pkg = await getPackage(id, viewer?.id ?? null);
  if (!pkg) return <MissingBox />;
  return <DetailView key={`${pkg.id}-${pkg.updatedAt.getTime()}`} pkg={pkg} viewer={viewer} />;
}

export default function PackageDetailPage({ params }: PageProps<"/packages/[id]">) {
  return (
    <BoxMain>
      <Suspense fallback={<BoxFallback />}>
        <Detail params={params} />
      </Suspense>
    </BoxMain>
  );
}
