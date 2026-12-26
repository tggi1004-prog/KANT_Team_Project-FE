// A-10 파일 업로드 (/admin/products/import)
import { ImportForm } from "../_components/ImportForm";

export default function ImportProductsPage() {
  return (
    <div className="flex flex-col gap-6 p-6">
      <ImportForm />
    </div>
  );
}
