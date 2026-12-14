import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { dbQuery } from "@/lib/db";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== "admin") {
      return NextResponse.json(
        { error: "Bạn không có quyền truy cập trang quản trị." },
        { status: 403 }
      );
    }

    const [phoneStats, userCount, convCount, unreadRes, usersRes] =
      await Promise.all([
        dbQuery<{
          total: number;
          available: number;
          reserved: number;
          sold: number;
        }>(`
          SELECT
            COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE status = 'available')::int AS available,
            COUNT(*) FILTER (WHERE status = 'reserved')::int AS reserved,
            COUNT(*) FILTER (WHERE status = 'sold')::int AS sold
          FROM phones
        `),
        dbQuery<{ total: number }>(
          `SELECT COUNT(*)::int AS total FROM users WHERE role = 'user'`
        ),
        dbQuery<{ total: number }>(
          `SELECT COUNT(*)::int AS total FROM conversations`
        ),
        dbQuery<{ total: number }>(`
          SELECT COUNT(*)::int AS total
          FROM messages m
          JOIN users u ON u.id = m.sender_id
          WHERE u.role = 'user' AND m.is_read = FALSE
        `),
        dbQuery<{
          id: number;
          full_name: string;
          email: string;
          phone: string;
          created_at: Date;
          conversation_count: number;
        }>(`
          SELECT u.id, u.full_name, u.email, u.phone, u.created_at,
                 COUNT(c.id)::int AS conversation_count
          FROM users u
          LEFT JOIN conversations c ON c.user_id = u.id
          WHERE u.role = 'user'
          GROUP BY u.id
          ORDER BY u.created_at DESC
          LIMIT 200
        `),
      ]);

    const p = phoneStats.rows[0] || {
      total: 0,
      available: 0,
      reserved: 0,
      sold: 0,
    };

    return NextResponse.json({
      stats: {
        totalPhones: p.total,
        availablePhones: p.available,
        reservedPhones: p.reserved,
        soldPhones: p.sold,
        totalUsers: userCount.rows[0]?.total ?? 0,
        totalConversations: convCount.rows[0]?.total ?? 0,
        unreadMessages: unreadRes.rows[0]?.total ?? 0,
      },
      users: usersRes.rows.map((u) => ({
        id: u.id,
        fullName: u.full_name,
        email: u.email,
        phone: u.phone,
        createdAt: u.created_at.toISOString(),
        conversationCount: u.conversation_count,
      })),
    });
  } catch (err) {
    console.error("Admin overview error:", err);
    return NextResponse.json(
      { error: "Không thể tải dữ liệu tổng quan." },
      { status: 500 }
    );
  }
}
