import { NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/auth";
import { dbQuery } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import {
  normalizeVietnamesePhone,
  validateRegistrationInput,
} from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const rawPhone = String(body.phone || "").trim();
    const password = String(body.password || "");
    const confirmPassword =
      typeof body.confirmPassword === "string"
        ? body.confirmPassword
        : undefined;

    const validation = validateRegistrationInput({
      fullName,
      email,
      phone: rawPhone,
      password,
      confirmPassword,
    });

    if (!validation.valid) {
      return NextResponse.json(
        { error: "Thông tin đăng ký chưa hợp lệ.", errors: validation.errors },
        { status: 400 }
      );
    }

    const phone = normalizeVietnamesePhone(rawPhone);

    const dupCheck = await dbQuery<{ email: string; phone: string }>(
      `SELECT email, phone FROM users WHERE LOWER(email) = $1 OR phone = $2 LIMIT 1`,
      [email, phone]
    );

    if (dupCheck.rows.length > 0) {
      const errors: Record<string, string> = {};
      if (dupCheck.rows[0].email.toLowerCase() === email) {
        errors.email = "Email này đã được đăng ký.";
      }
      if (dupCheck.rows[0].phone === phone) {
        errors.phone = "Số điện thoại này đã được đăng ký.";
      }
      return NextResponse.json(
        {
          error: Object.values(errors)[0] || "Tài khoản đã tồn tại.",
          errors,
        },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);
    const insertRes = await dbQuery<{
      id: number;
      username: string | null;
      full_name: string;
      email: string;
      phone: string;
      role: "admin" | "user";
      created_at: Date;
    }>(
      `INSERT INTO users (full_name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, 'user')
       RETURNING id, username, full_name, email, phone, role, created_at`,
      [fullName, email, phone, passwordHash]
    );

    const row = insertRes.rows[0];
    await setSessionCookie({ id: row.id, role: row.role });

    return NextResponse.json(
      {
        user: {
          id: row.id,
          username: row.username,
          fullName: row.full_name,
          email: row.email,
          phone: row.phone,
          role: row.role,
          createdAt: row.created_at.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Không thể đăng ký lúc này. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
