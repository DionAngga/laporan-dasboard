import { Suspense } from "react";
import { Dashboard } from "@/components/Dashboard";
import { loadInventory } from "@/lib/inventory";

async function InventoryPage() {
  const data = await loadInventory();
  return <Dashboard initial={data} />;
}

export default function Page() {
  return (
    <Suspense fallback={<p className="boot">Memuat data</p>}>
      <InventoryPage />
    </Suspense>
  );
}
