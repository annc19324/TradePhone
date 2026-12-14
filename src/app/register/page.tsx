"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import {
  getPasswordChecks,
  validateEmail,
  validateFullName,
  validatePassword,
  validatePhoneNumber,
  validateRegistrationInput,
} from "@/lib/validation";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const { refreshAuth } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const passChecks = getPasswordChecks(password);

  const handleBlur = (field: string) => {
    const next = { ...fieldErrors };
    if (field === "fullName") {
      const err = validateFullName(fullName);
      if (err) next.fullName = err;
      else delete next.fullName;
    } else if (field === "email") {
      const err = validateEmail(email);
      if (err) next.email = err;
      else delete next.email;
    } else if (field === "phone") {
      const err = validatePhoneNumber(phone);
      if (err) next.phone = err;
      else delete next.phone;
    } else if (field === "password") {
      const err = validatePassword(password);
      if (err) next.password = err;
      else delete next.password;
    } else if (field === "confirmPassword") {
      if (confirmPassword !== password) {
        next.confirmPassword = "Mật khẩu xác nhận không khớp.";
      } else {
        delete next.confirmPassword;
      }
    }
    setFieldErrors(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const validation = validateRegistrationInput({
      fullName,
      email,
      phone,
      password,
      confirmPassword,
    });

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      setFormError("Vui lòng kiểm tra lại các trường bị báo lỗi.");
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          password,
          confirmPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.errors) setFieldErrors(data.errors);
        setFormError(data.error || "Đăng ký không thành công.");
        return;
      }

      await refreshAuth();

      const safeRedirect =
        redirectParam && redirectParam.startsWith("/")
          ? redirectParam
          : "/messages";
      router.push(safeRedirect);
      router.refresh();
    } catch {
      setFormError("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-lg items-center px-4 py-10">
      <div className="w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-950 text-sky-400">
            <i className="fa-solid fa-user-plus text-lg" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-950">
            Tạo tài khoản khách hàng
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Chỉ cần tạo tài khoản khi muốn nhắn tin trao đổi hoặc định giá
            Trade-in.
          </p>
        </div>

        {formError && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium text-rose-700">
            <i className="fa-solid fa-circle-exclamation mt-0.5" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {/* Full Name */}
          <div>
            <label
              htmlFor="fullName"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Họ và tên <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <i
                className="fa-solid fa-id-card pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400"
                aria-hidden="true"
              />
              <input
                id="fullName"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                onBlur={() => handleBlur("fullName")}
                placeholder="Nguyễn Văn A"
                className={`w-full rounded-xl border bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-950 outline-none transition-colors focus:bg-white ${
                  fieldErrors.fullName
                    ? "border-rose-400 focus:border-rose-500"
                    : "border-slate-200 focus:border-sky-500"
                }`}
              />
            </div>
            {fieldErrors.fullName && (
              <p className="mt-1 text-xs text-rose-600">
                <i className="fa-solid fa-triangle-exclamation mr-1" aria-hidden="true" />
                {fieldErrors.fullName}
              </p>
            )}
          </div>

          {/* Email */}
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Email <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <i
                className="fa-solid fa-envelope pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400"
                aria-hidden="true"
              />
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => handleBlur("email")}
                placeholder="example@gmail.com"
                className={`w-full rounded-xl border bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-950 outline-none transition-colors focus:bg-white ${
                  fieldErrors.email
                    ? "border-rose-400 focus:border-rose-500"
                    : "border-slate-200 focus:border-sky-500"
                }`}
              />
            </div>
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-rose-600">
                <i className="fa-solid fa-triangle-exclamation mr-1" aria-hidden="true" />
                {fieldErrors.email}
              </p>
            )}
          </div>

          {/* Phone */}
          <div>
            <label
              htmlFor="phone"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Số điện thoại <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <i
                className="fa-solid fa-phone pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400"
                aria-hidden="true"
              />
              <input
                id="phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                onBlur={() => handleBlur("phone")}
                placeholder="0912345678"
                className={`w-full rounded-xl border bg-slate-50 py-2.5 pl-10 pr-4 font-mono text-sm text-slate-950 outline-none transition-colors focus:bg-white ${
                  fieldErrors.phone
                    ? "border-rose-400 focus:border-rose-500"
                    : "border-slate-200 focus:border-sky-500"
                }`}
              />
            </div>
            {fieldErrors.phone && (
              <p className="mt-1 text-xs text-rose-600">
                <i className="fa-solid fa-triangle-exclamation mr-1" aria-hidden="true" />
                {fieldErrors.phone}
              </p>
            )}
          </div>

          {/* Password */}
          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Mật khẩu <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <i
                className="fa-solid fa-lock pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400"
                aria-hidden="true"
              />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => handleBlur("password")}
                placeholder="Tối thiểu 8 ký tự"
                className={`w-full rounded-xl border bg-slate-50 py-2.5 pl-10 pr-11 text-sm text-slate-950 outline-none transition-colors focus:bg-white ${
                  fieldErrors.password
                    ? "border-rose-400 focus:border-rose-500"
                    : "border-slate-200 focus:border-sky-500"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-slate-400 hover:text-slate-700"
              >
                <i
                  className={`fa-solid ${showPassword ? "fa-eye-slash" : "fa-eye"} text-xs`}
                  aria-hidden="true"
                />
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-rose-600">
                <i className="fa-solid fa-triangle-exclamation mr-1" aria-hidden="true" />
                {fieldErrors.password}
              </p>
            )}

            <div className="mt-2 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-50 p-2.5 text-[11px]">
              <span
                className={
                  passChecks.minLength ? "text-emerald-600 font-medium" : "text-slate-400"
                }
              >
                <i
                  className={`fa-solid ${
                    passChecks.minLength ? "fa-circle-check" : "fa-circle"
                  } mr-1.5 text-[10px]`}
                  aria-hidden="true"
                />
                Ít nhất 8 ký tự
              </span>
              <span
                className={
                  passChecks.hasUpper ? "text-emerald-600 font-medium" : "text-slate-400"
                }
              >
                <i
                  className={`fa-solid ${
                    passChecks.hasUpper ? "fa-circle-check" : "fa-circle"
                  } mr-1.5 text-[10px]`}
                  aria-hidden="true"
                />
                Có chữ in hoa (A-Z)
              </span>
              <span
                className={
                  passChecks.hasLower ? "text-emerald-600 font-medium" : "text-slate-400"
                }
              >
                <i
                  className={`fa-solid ${
                    passChecks.hasLower ? "fa-circle-check" : "fa-circle"
                  } mr-1.5 text-[10px]`}
                  aria-hidden="true"
                />
                Có chữ thường (a-z)
              </span>
              <span
                className={
                  passChecks.hasDigit ? "text-emerald-600 font-medium" : "text-slate-400"
                }
              >
                <i
                  className={`fa-solid ${
                    passChecks.hasDigit ? "fa-circle-check" : "fa-circle"
                  } mr-1.5 text-[10px]`}
                  aria-hidden="true"
                />
                Có chữ số (0-9)
              </span>
            </div>
          </div>

          {/* Confirm Password */}
          <div>
            <label
              htmlFor="confirmPassword"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Xác nhận mật khẩu <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <i
                className="fa-solid fa-shield-halved pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400"
                aria-hidden="true"
              />
              <input
                id="confirmPassword"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                onBlur={() => handleBlur("confirmPassword")}
                placeholder="Nhập lại mật khẩu"
                className={`w-full rounded-xl border bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-950 outline-none transition-colors focus:bg-white ${
                  fieldErrors.confirmPassword
                    ? "border-rose-400 focus:border-rose-500"
                    : "border-slate-200 focus:border-sky-500"
                }`}
              />
            </div>
            {fieldErrors.confirmPassword && (
              <p className="mt-1 text-xs text-rose-600">
                <i className="fa-solid fa-triangle-exclamation mr-1" aria-hidden="true" />
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-950 py-3 text-sm font-semibold text-white transition-colors hover:bg-sky-600 disabled:opacity-60"
          >
            <i
              className={`fa-solid ${
                submitting ? "fa-spinner fa-spin" : "fa-user-plus"
              } text-xs`}
              aria-hidden="true"
            />
            <span>{submitting ? "Đang tạo tài khoản..." : "Tạo tài khoản"}</span>
          </button>
        </form>

        <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-500">
          Đã có tài khoản?{" "}
          <Link
            href={
              redirectParam
                ? `/login?redirect=${encodeURIComponent(redirectParam)}`
                : "/login"
            }
            className="font-semibold text-sky-600 hover:text-sky-700"
          >
            Đăng nhập ngay
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center text-slate-400">
          <i className="fa-solid fa-spinner fa-spin text-xl" aria-hidden="true" />
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
