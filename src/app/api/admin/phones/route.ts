import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { dbQuery, ensureDatabaseReady, getPool } from "@/lib/db";
import { getPhoneById } from "@/lib/phones";
import { validatePhoneListingInput } from "@/lib/validation";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== "admin") {
      return NextResponse.json(
        { error: "Chỉ quản trị viên mới được đăng sản phẩm." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const validation = validatePhoneListingInput({
      title: body.title,
      brand: body.brand,
      price: body.price,
      tradeType: body.tradeType || "both",
      condition: body.condition || "Likenew 99%",
      status: body.status || "available",
    });

    if (!validation.valid) {
      return NextResponse.json(
        { error: "Thông tin máy chưa hợp lệ.", errors: validation.errors },
        { status: 400 }
      );
    }

    const rawImageIds: string[] = Array.isArray(body.imageIds)
      ? body.imageIds.filter(
          (id: unknown): id is string =>
            typeof id === "string" && UUID_REGEX.test(id)
        )
      : [];

    const coverImageId =
      typeof body.coverImageId === "string" && UUID_REGEX.test(body.coverImageId)
        ? body.coverImageId
        : rawImageIds[0] || null;

    await ensureDatabaseReady();
    const client = await getPool().connect();

    try {
      await client.query("BEGIN");

      const insertRes = await client.query<{ id: number }>(
        `INSERT INTO phones (
          title, brand, price, trade_type, trade_note, condition,
          storage, ram, color, battery_health, warranty, accessories,
          description, status, featured, created_by
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
        RETURNING id`,
        [
          String(body.title).trim(),
          String(body.brand).trim(),
          Math.round(Number(body.price)),
          body.tradeType || "both",
          body.tradeNote ? String(body.tradeNote).trim() : null,
          String(body.condition || "Likenew 99%").trim(),
          body.storage ? String(body.storage).trim() : null,
          body.ram ? String(body.ram).trim() : null,
          body.color ? String(body.color).trim() : null,
          body.batteryHealth ? String(body.batteryHealth).trim() : null,
          body.warranty ? String(body.warranty).trim() : null,
          body.accessories ? String(body.accessories).trim() : null,
          body.description ? String(body.description).trim() : null,
          body.status || "available",
          Boolean(body.featured),
          user.id,
        ]
      );

      const phoneId = insertRes.rows[0].id;

      for (let i = 0; i < rawImageIds.length; i++) {
        const imgId = rawImageIds[i];
        await client.query(
          `INSERT INTO phone_images (phone_id, image_id, sort_order, is_cover)
           VALUES ($1, $2, $3, $4)`,
          [phoneId, imgId, i, imgId === coverImageId]
        );
      }

      await client.query("COMMIT");

      const created = await getPhoneById(phoneId);
      return NextResponse.json({ phone: created }, { status: 201 });
    } catch (txErr) {
      await client.query("ROLLBACK");
      throw txErr;
    } finally {
      client.release();
    }
  } catch (err) {
    console.error("Create phone error:", err);
    return NextResponse.json(
      { error: "Không thể thêm điện thoại mới." },
      { status: 500 }
    );
  }
}

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const res = await dbQuery(`SELECT COUNT(*)::int AS total FROM phones`);
  return NextResponse.json({ total: res.rows[0]?.total ?? 0 });
}
