import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { dbQuery } from "@/lib/db";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ user: null, unreadCount: 0 });
    }

    let unreadCount = 0;
    if (user.role === "admin") {
      const res = await dbQuery<{ total: number }>(
        `SELECT COUNT(*)::int AS total
         FROM messages m
         JOIN users u ON u.id = m.sender_id
         WHERE u.role = 'user' AND m.is_read = FALSE`
      );
      unreadCount = res.rows[0]?.total ?? 0;
    } else {
      const res = await dbQuery<{ total: number }>(
        `SELECT COUNT(*)::int AS total
         FROM messages m
         JOIN conversations c ON c.id = m.conversation_id
         JOIN users u ON u.id = m.sender_id
         WHERE c.user_id = $1 AND u.role = 'admin' AND m.is_read = FALSE`,
        [user.id]
      );
      unreadCount = res.rows[0]?.total ?? 0;
    }

    return NextResponse.json({ user, unreadCount });
  } catch (err) {
    console.error("Auth me error:", err);
    return NextResponse.json({ user: null, unreadCount: 0 }, { status: 200 });
  }
}
