import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { dbQuery } from "@/lib/db";
import type { ChatMessage, PhoneStatus, UserRole } from "@/lib/types";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để xem tin nhắn." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const convId = Number(id);
    if (!Number.isInteger(convId) || convId <= 0) {
      return NextResponse.json(
        { error: "Mã hội thoại không hợp lệ." },
        { status: 400 }
      );
    }

    const convRes = await dbQuery<{
      id: number;
      user_id: number;
      phone_id: number | null;
      subject: string | null;
      last_message_at: Date;
      created_at: Date;
      customer_name: string;
      customer_email: string;
      customer_phone: string;
      phone_title: string | null;
      phone_price: string | number | null;
      phone_status: PhoneStatus | null;
      phone_cover_image_id: string | null;
    }>(
      `SELECT
        c.id, c.user_id, c.phone_id, c.subject, c.last_message_at, c.created_at,
        u.full_name AS customer_name,
        u.email AS customer_email,
        u.phone AS customer_phone,
        p.title AS phone_title,
        p.price AS phone_price,
        p.status AS phone_status,
        (
          SELECT pi.image_id
          FROM phone_images pi
          WHERE pi.phone_id = p.id
          ORDER BY pi.is_cover DESC, pi.sort_order ASC, pi.id ASC
          LIMIT 1
        ) AS phone_cover_image_id
      FROM conversations c
      JOIN users u ON u.id = c.user_id
      LEFT JOIN phones p ON p.id = c.phone_id
      WHERE c.id = $1
      LIMIT 1`,
      [convId]
    );

    if (convRes.rows.length === 0) {
      return NextResponse.json(
        { error: "Không tìm thấy cuộc trò chuyện." },
        { status: 404 }
      );
    }

    const conv = convRes.rows[0];
    if (user.role !== "admin" && conv.user_id !== user.id) {
      return NextResponse.json(
        { error: "Bạn không có quyền xem hội thoại này." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const markRead = searchParams.get("markRead") !== "false";

    if (markRead) {
      const otherRole = user.role === "admin" ? "user" : "admin";
      await dbQuery(
        `UPDATE messages m
         SET is_read = TRUE
         FROM users u
         WHERE m.sender_id = u.id
           AND m.conversation_id = $1
           AND u.role = $2
           AND m.is_read = FALSE`,
        [convId, otherRole]
      );
    }

    const msgRes = await dbQuery<{
      id: number;
      conversation_id: number;
      sender_id: number;
      sender_name: string;
      sender_role: UserRole;
      content: string;
      image_id: string | null;
      is_read: boolean;
      created_at: Date;
    }>(
      `SELECT
        m.id, m.conversation_id, m.sender_id,
        u.full_name AS sender_name,
        u.role AS sender_role,
        m.content, m.image_id, m.is_read, m.created_at
      FROM messages m
      JOIN users u ON u.id = m.sender_id
      WHERE m.conversation_id = $1
      ORDER BY m.created_at ASC, m.id ASC`,
      [convId]
    );

    const messages: ChatMessage[] = msgRes.rows.map((m) => ({
      id: m.id,
      conversationId: m.conversation_id,
      senderId: m.sender_id,
      senderName: m.sender_name,
      senderRole: m.sender_role,
      content: m.content,
      imageUrl: m.image_id ? `/api/images/${m.image_id}` : null,
      isRead: m.is_read,
      createdAt: m.created_at.toISOString(),
    }));

    return NextResponse.json({
      conversation: {
        id: conv.id,
        userId: conv.user_id,
        phoneId: conv.phone_id,
        subject: conv.subject,
        lastMessageAt: conv.last_message_at.toISOString(),
        createdAt: conv.created_at.toISOString(),
        customer: {
          id: conv.user_id,
          fullName: conv.customer_name,
          email: conv.customer_email,
          phone: conv.customer_phone,
        },
        phone: conv.phone_id
          ? {
              id: conv.phone_id,
              title: conv.phone_title || "Sản phẩm đã xóa",
              price: Number(conv.phone_price || 0),
              status: conv.phone_status || "available",
              coverImageUrl: conv.phone_cover_image_id
                ? `/api/images/${conv.phone_cover_image_id}`
                : null,
            }
          : null,
      },
      messages,
    });
  } catch (err) {
    console.error("Get messages error:", err);
    return NextResponse.json(
      { error: "Không thể tải tin nhắn." },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để gửi tin nhắn." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const convId = Number(id);
    if (!Number.isInteger(convId) || convId <= 0) {
      return NextResponse.json(
        { error: "Mã hội thoại không hợp lệ." },
        { status: 400 }
      );
    }

    const convRes = await dbQuery<{ id: number; user_id: number }>(
      `SELECT id, user_id FROM conversations WHERE id = $1 LIMIT 1`,
      [convId]
    );

    if (convRes.rows.length === 0) {
      return NextResponse.json(
        { error: "Không tìm thấy cuộc trò chuyện." },
        { status: 404 }
      );
    }

    if (user.role !== "admin" && convRes.rows[0].user_id !== user.id) {
      return NextResponse.json(
        { error: "Bạn không có quyền gửi tin nhắn trong hội thoại này." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const content = String(body.content || "").trim();
    const imageId =
      typeof body.imageId === "string" && UUID_REGEX.test(body.imageId)
        ? body.imageId
        : null;

    if (!content && !imageId) {
      return NextResponse.json(
        { error: "Vui lòng nhập nội dung tin nhắn hoặc chọn ảnh." },
        { status: 400 }
      );
    }

    if (content.length > 2000) {
      return NextResponse.json(
        { error: "Tin nhắn tối đa 2000 ký tự." },
        { status: 400 }
      );
    }

    const insertRes = await dbQuery<{
      id: number;
      conversation_id: number;
      sender_id: number;
      content: string;
      image_id: string | null;
      is_read: boolean;
      created_at: Date;
    }>(
      `INSERT INTO messages (conversation_id, sender_id, content, image_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, conversation_id, sender_id, content, image_id, is_read, created_at`,
      [convId, user.id, content, imageId]
    );

    await dbQuery(
      `UPDATE conversations SET last_message_at = NOW() WHERE id = $1`,
      [convId]
    );

    const row = insertRes.rows[0];
    return NextResponse.json(
      {
        message: {
          id: row.id,
          conversationId: row.conversation_id,
          senderId: row.sender_id,
          senderName: user.fullName,
          senderRole: user.role,
          content: row.content,
          imageUrl: row.image_id ? `/api/images/${row.image_id}` : null,
          isRead: row.is_read,
          createdAt: row.created_at.toISOString(),
        } satisfies ChatMessage,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Send message error:", err);
    return NextResponse.json(
      { error: "Không thể gửi tin nhắn. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
