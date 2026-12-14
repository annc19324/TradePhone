import { listPhones } from "@/lib/phones";
import { CatalogClient } from "@/components/CatalogClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const phones = await listPhones();
  return <CatalogClient initialPhones={phones} />;
}
