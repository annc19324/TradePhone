import { NextResponse } from "next/server";
import { getPhoneById } from "@/lib/phones";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const phoneId = Number(id);
    if (!Number.isInteger(phoneId) || phoneId <= 0) {
      return NextResponse.json(
        { error: "Mã sản phẩm không hợp lệ." },
        { status: 400 }
      );
    }

    const phone = await getPhoneById(phoneId);
    if (!phone) {
      return NextResponse.json(
        { error: "Không tìm thấy điện thoại này." },
        { status: 404 }
      );
    }

    return NextResponse.json({ phone });
  } catch (err) {
    console.error("Get phone error:", err);
    return NextResponse.json(
      { error: "Không thể tải thông tin điện thoại." },
      { status: 500 }
    );
  }
}
