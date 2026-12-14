import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { dbQuery, ensureDatabaseReady, getPool } from "@/lib/db";
import { getPhoneById } from "@/lib/phones";
import { validatePhoneListingInput } from "@/lib/validation";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== "admin") {
      return NextResponse.json(
        { error: "Chỉ quản trị viên mới được chỉnh sửa." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const phoneId = Number(id);
    if (!Number.isInteger(phoneId) || phoneId <= 0) {
      return NextResponse.json(
        { error: "Mã sản phẩm không hợp lệ." },
        { status: 400 }
      );
    }

    const existing = await getPhoneById(phoneId);
    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy điện thoại." },
        { status: 404 }
      );
    }

    const body = await request.json();

    // Support quick status-only update
    if (
      Object.keys(body).length === 1 &&
      typeof body.status === "string" &&
      ["available", "reserved", "sold"].includes(body.status)
    ) {
      await dbQuery(
        `UPDATE phones SET status = $1, updated_at = NOW() WHERE id = $2`,
        [body.status, phoneId]
      );
      const updated = await getPhoneById(phoneId);
      return NextResponse.json({ phone: updated });
    }

    const validation = validatePhoneListingInput({
      title: body.title ?? existing.title,
      brand: body.brand ?? existing.brand,
      price: body.price ?? existing.price,
      tradeType: body.tradeType ?? existing.tradeType,
      condition: body.condition ?? existing.condition,
      status: body.status ?? existing.status,
    });

    if (!validation.valid) {
      return NextResponse.json(
        { error: "Thông tin cập nhật chưa hợp lệ.", errors: validation.errors },
        { status: 400 }
      );
    }

    await ensureDatabaseReady();
    const client = await getPool().connect();

    try {
      await client.query("BEGIN");

      await client.query(
        `UPDATE phones SET
          title = $1,
          brand = $2,
          price = $3,
          trade_type = $4,
          trade_note = $5,
          condition = $6,
          storage = $7,
          ram = $8,
          color = $9,
          battery_health = $10,
          warranty = $11,
          accessories = $12,
          description = $13,
          status = $14,
          featured = $15,
          updated_at = NOW()
        WHERE id = $16`,
        [
          String(body.title ?? existing.title).trim(),
          String(body.brand ?? existing.brand).trim(),
          Math.round(Number(body.price ?? existing.price)),
          body.tradeType ?? existing.tradeType,
          body.tradeNote !== undefined
            ? body.tradeNote
              ? String(body.tradeNote).trim()
              : null
            : existing.tradeNote,
          String(body.condition ?? existing.condition).trim(),
          body.storage !== undefined
            ? body.storage
              ? String(body.storage).trim()
              : null
            : existing.storage,
          body.ram !== undefined
            ? body.ram
              ? String(body.ram).trim()
              : null
            : existing.ram,
          body.color !== undefined
            ? body.color
              ? String(body.color).trim()
              : null
            : existing.color,
          body.batteryHealth !== undefined
            ? body.batteryHealth
              ? String(body.batteryHealth).trim()
              : null
            : existing.batteryHealth,
          body.warranty !== undefined
            ? body.warranty
              ? String(body.warranty).trim()
              : null
            : existing.warranty,
          body.accessories !== undefined
            ? body.accessories
              ? String(body.accessories).trim()
              : null
            : existing.accessories,
          body.description !== undefined
            ? body.description
              ? String(body.description).trim()
              : null
            : existing.description,
          body.status ?? existing.status,
          body.featured !== undefined ? Boolean(body.featured) : existing.featured,
          phoneId,
        ]
      );

      if (Array.isArray(body.imageIds)) {
        const imageIds: string[] = body.imageIds.filter(
          (img: unknown): img is string =>
            typeof img === "string" && UUID_REGEX.test(img)
        );
        const coverImageId =
          typeof body.coverImageId === "string" &&
          UUID_REGEX.test(body.coverImageId)
            ? body.coverImageId
            : imageIds[0] || null;

        await client.query(`DELETE FROM phone_images WHERE phone_id = $1`, [
          phoneId,
        ]);

        for (let i = 0; i < imageIds.length; i++) {
          const imgId = imageIds[i];
          await client.query(
            `INSERT INTO phone_images (phone_id, image_id, sort_order, is_cover)
             VALUES ($1, $2, $3, $4)`,
            [phoneId, imgId, i, imgId === coverImageId]
          );
        }
      }

      await client.query("COMMIT");

      const updated = await getPhoneById(phoneId);
      return NextResponse.json({ phone: updated });
    } catch (txErr) {
      await client.query("ROLLBACK");
      throw txErr;
    } finally {
      client.release();
    }
  } catch (err) {
    console.error("Update phone error:", err);
    return NextResponse.json(
      { error: "Không thể cập nhật thông tin điện thoại." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== "admin") {
      return NextResponse.json(
        { error: "Chỉ quản trị viên mới được xóa sản phẩm." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const phoneId = Number(id);
    if (!Number.isInteger(phoneId) || phoneId <= 0) {
      return NextResponse.json(
        { error: "Mã sản phẩm không hợp lệ." },
        { status: 400 }
      );
    }

    const res = await dbQuery<{ id: number }>(
      `DELETE FROM phones WHERE id = $1 RETURNING id`,
      [phoneId]
    );

    if (res.rows.length === 0) {
      return NextResponse.json(
        { error: "Không tìm thấy sản phẩm để xóa." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, id: phoneId });
  } catch (err) {
    console.error("Delete phone error:", err);
    return NextResponse.json(
      { error: "Không thể xóa sản phẩm." },
      { status: 500 }
    );
  }
}
