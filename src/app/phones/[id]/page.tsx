import { notFound } from "next/navigation";
import { getPhoneById } from "@/lib/phones";
import { PhoneDetailClient } from "@/components/PhoneDetailClient";

export const dynamic = "force-dynamic";

export default async function PhoneDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  const phoneId = Number(id);
  if (!Number.isInteger(phoneId) || phoneId <= 0) {
    notFound();
  }

  const phone = await getPhoneById(phoneId);
  if (!phone) {
    notFound();
  }

  return <PhoneDetailClient phone={phone} />;
}
