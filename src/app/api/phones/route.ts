import { NextResponse } from "next/server";
import { listPhones } from "@/lib/phones";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const phones = await listPhones({
      q: searchParams.get("q") || undefined,
      brand: searchParams.get("brand") || undefined,
      tradeType: searchParams.get("tradeType") || undefined,
      condition: searchParams.get("condition") || undefined,
      status: searchParams.get("status") || undefined,
      sort: searchParams.get("sort") || undefined,
    });

    return NextResponse.json({ phones, total: phones.length });
  } catch (err) {
    console.error("List phones error:", err);
    return NextResponse.json(
      { error: "Không thể tải danh sách điện thoại." },
      { status: 500 }
    );
  }
}
