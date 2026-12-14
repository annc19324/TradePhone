import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { dbQuery } from "@/lib/db";
import type { ConversationSummary, PhoneStatus, UserRole } from "@/lib/types";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface ConvRow {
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
  last_message_text: string | null;
  last_message_image_id: string | null;
  last_sender_role: UserRole | null;
  unread_count: number;
}

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để xem tin nhắn." },
        { status: 401 }
      );
    }

    const isAdmin = user.role === "admin";
    const whereClause = isAdmin ? "" : "WHERE c.user_id = $1";
    const params = isAdmin ? [] : [user.id];
    const unreadSenderRole = isAdmin ? "user" : "admin";

    const res = await dbQuery<ConvRow>(
      `SELECT
        c.id,
        c.user_id,
        c.phone_id,
        c.subject,
        c.last_message_at,
        c.created_at,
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
        ) AS phone_cover_image_id,
        lm.content AS last_message_text,
        lm.image_id AS last_message_image_id,
        lm_sender.role AS last_sender_role,
        (
          SELECT COUNT(*)::int
          FROM messages m2
          JOIN users u2 ON u2.id = m2.sender_id
          WHERE m2.conversation_id = c.id
            AND u2.role = '${unreadSenderRole}'
            AND m2.is_read = FALSE
        ) AS unread_count
      FROM conversations c
      JOIN users u ON u.id = c.user_id
      LEFT JOIN phones p ON p.id = c.phone_id
      LEFT JOIN LATERAL (
        SELECT m.content, m.image_id, m.sender_id
        FROM messages m
        WHERE m.conversation_id = c.id
        ORDER BY m.created_at DESC, m.id DESC
        LIMIT 1
      ) lm ON TRUE
      LEFT JOIN users lm_sender ON lm_sender.id = lm.sender_id
      ${whereClause}
      ORDER BY c.last_message_at DESC, c.id DESC`,
      params
    );

    const conversations: ConversationSummary[] = res.rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      phoneId: r.phone_id,
      subject: r.subject,
      lastMessageAt: r.last_message_at.toISOString(),
      createdAt: r.created_at.toISOString(),
      lastMessageText: r.last_message_text,
      lastMessageHasImage: Boolean(r.last_message_image_id),
      lastSenderRole: r.last_sender_role,
      unreadCount: r.unread_count,
      customer: {
        id: r.user_id,
        fullName: r.customer_name,
        email: r.customer_email,
        phone: r.customer_phone,
      },
      phone: r.phone_id
        ? {
            id: r.phone_id,
            title: r.phone_title || "Sản phẩm đã xóa",
            price: Number(r.phone_price || 0),
            status: r.phone_status || "available",
            coverImageUrl: r.phone_cover_image_id
              ? `/api/images/${r.phone_cover_image_id}`
              : null,
          }
        : null,
    }));

    return NextResponse.json({ conversations });
  } catch (err) {
    console.error("List conversations error:", err);
    return NextResponse.json(
      { error: "Không thể tải danh sách hội thoại." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để bắt đầu nhắn tin." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const rawPhoneId = body.phoneId ? Number(body.phoneId) : null;
    const phoneId =
      rawPhoneId && Number.isInteger(rawPhoneId) && rawPhoneId > 0
        ? rawPhoneId
        : null;
    const subject = body.subject
      ? String(body.subject).trim().slice(0, 200)
      : null;
    const initialMessage = body.initialMessage
      ? String(body.initialMessage).trim().slice(0, 2000)
      : "";
    const imageId =
      typeof body.imageId === "string" && UUID_REGEX.test(body.imageId)
        ? body.imageId
        : null;

    // Admin can optionally start a conversation with a specific customer userId
    const targetUserId =
      user.role === "admin" && body.userId ? Number(body.userId) : user.id;

    if (!Number.isInteger(targetUserId) || targetUserId <= 0) {
      return NextResponse.json(
        { error: "Người dùng không hợp lệ." },
        { status: 400 }
      );
    }

    let conversationId: number;

    if (phoneId) {
      const existing = await dbQuery<{ id: number }>(
        `SELECT id FROM conversations
         WHERE user_id = $1 AND phone_id = $2
         ORDER BY last_message_at DESC
         LIMIT 1`,
        [targetUserId, phoneId]
      );
      if (existing.rows.length > 0) {
        conversationId = existing.rows[0].id;
      } else {
        const phoneCheck = await dbQuery<{ title: string }>(
          `SELECT title FROM phones WHERE id = $1 LIMIT 1`,
          [phoneId]
        );
        const derivedSubject =
          subject ||
          (phoneCheck.rows[0]
            ? `Trao đổi về ${phoneCheck.rows[0].title}`
            : "Trao đổi sản phẩm");

        const created = await dbQuery<{ id: number }>(
          `INSERT INTO conversations (user_id, phone_id, subject)
           VALUES ($1, $2, $3)
           RETURNING id`,
          [targetUserId, phoneId, derivedSubject]
        );
        conversationId = created.rows[0].id;
      }
    } else {
      const existing = await dbQuery<{ id: number }>(
        `SELECT id FROM conversations
         WHERE user_id = $1 AND phone_id IS NULL
         ORDER BY last_message_at DESC
         LIMIT 1`,
        [targetUserId]
      );
      if (existing.rows.length > 0 && !body.forceNew) {
        conversationId = existing.rows[0].id;
      } else {
        const created = await dbQuery<{ id: number }>(
          `INSERT INTO conversations (user_id, phone_id, subject)
           VALUES ($1, NULL, $2)
           RETURNING id`,
          [targetUserId, subject || "Tư vấn & Thu cũ đổi mới"]
        );
        conversationId = created.rows[0].id;
      }
    }

    if (initialMessage || imageId) {
      await dbQuery(
        `INSERT INTO messages (conversation_id, sender_id, content, image_id)
         VALUES ($1, $2, $3, $4)`,
        [conversationId, user.id, initialMessage, imageId]
      );
      await dbQuery(
        `UPDATE conversations SET last_message_at = NOW() WHERE id = $1`,
        [conversationId]
      );
    }

    return NextResponse.json({ conversationId }, { status: 201 });
  } catch (err) {
    console.error("Create conversation error:", err);
    return NextResponse.json(
      { error: "Không thể tạo cuộc trò chuyện." },
      { status: 500 }
    );
  }
}
