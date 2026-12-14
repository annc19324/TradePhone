import { NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/auth";
import { dbQuery } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { normalizeVietnamesePhone } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawIdentifier = String(body.identifier || "").trim();
    const password = String(body.password || "");

    if (!rawIdentifier || !password) {
      return NextResponse.json(
        { error: "Vui lòng nhập đầy đủ tài khoản và mật khẩu." },
        { status: 400 }
      );
    }

    const lowerIdentifier = rawIdentifier.toLowerCase();
    const normalizedPhone = normalizeVietnamesePhone(rawIdentifier);

    const res = await dbQuery<{
      id: number;
      username: string | null;
      full_name: string;
      email: string;
      phone: string;
      password_hash: string;
      role: "admin" | "user";
      created_at: Date;
    }>(
      `SELECT id, username, full_name, email, phone, password_hash, role, created_at
       FROM users
       WHERE LOWER(username) = $1 OR LOWER(email) = $1 OR phone = $2
       LIMIT 1`,
      [lowerIdentifier, normalizedPhone]
    );

    if (res.rows.length === 0) {
      return NextResponse.json(
        { error: "Tài khoản hoặc mật khẩu không chính xác." },
        { status: 401 }
      );
    }

    const row = res.rows[0];
    if (!verifyPassword(password, row.password_hash)) {
      return NextResponse.json(
        { error: "Tài khoản hoặc mật khẩu không chính xác." },
        { status: 401 }
      );
    }

    await setSessionCookie({ id: row.id, role: row.role });

    return NextResponse.json({
      user: {
        id: row.id,
        username: row.username,
        fullName: row.full_name,
        email: row.email,
        phone: row.phone,
        role: row.role,
        createdAt: row.created_at.toISOString(),
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Không thể đăng nhập lúc này. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
