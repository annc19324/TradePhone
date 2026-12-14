import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { dbQuery } from "@/lib/db";

export const runtime = "nodejs";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

const MAX_SIZE_BYTES = 4 * 1024 * 1024; // 4MB (safely under Vercel 4.5MB body limit)

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để tải ảnh lên." },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Không tìm thấy tệp ảnh tải lên." },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Chỉ hỗ trợ định dạng ảnh JPG, PNG, WebP, GIF hoặc AVIF." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Kích thước ảnh phải nhỏ hơn 4MB." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const res = await dbQuery<{ id: string }>(
      `INSERT INTO uploaded_images (mime_type, size_bytes, data, uploaded_by)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [file.type, buffer.length, buffer, user.id]
    );

    const id = res.rows[0].id;
    return NextResponse.json(
      {
        id,
        url: `/api/images/${id}`,
        mimeType: file.type,
        sizeBytes: buffer.length,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Image upload error:", err);
    return NextResponse.json(
      { error: "Lỗi tải ảnh lên. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
