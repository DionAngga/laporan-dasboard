import { loadInventory } from "@/lib/inventory";

export async function GET() {
  const data = await loadInventory();
  return Response.json(data);
}
