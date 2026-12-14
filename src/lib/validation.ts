import type { PhoneStatus, TradeType } from "./types";

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export const PHONE_BRANDS = [
  "Apple",
  "Samsung",
  "Xiaomi",
  "OPPO",
  "Vivo",
  "Google",
  "OnePlus",
  "Sony",
  "ASUS",
  "Realme",
  "Khác",
] as const;

export const PHONE_CONDITIONS = [
  "Mới 100% Fullbox",
  "Likenew 99%",
  "Đẹp 98%",
  "Khá 95%",
  "Cũ / Có trầy nhẹ",
] as const;

export const TRADE_TYPE_LABELS: Record<TradeType, string> = {
  both: "Bán & Thu cũ đổi mới",
  trade: "Chỉ Trade-in / Đổi máy",
  sell: "Chỉ bán thẳng",
};

export const PHONE_STATUS_LABELS: Record<PhoneStatus, string> = {
  available: "Còn hàng",
  reserved: "Đang giao dịch",
  sold: "Đã bán",
};

export function normalizeVietnamesePhone(raw: string): string {
  const cleaned = raw.replace(/[\s.\-()]/g, "").trim();
  if (cleaned.startsWith("+84")) {
    return "0" + cleaned.slice(3);
  }
  if (cleaned.startsWith("84") && cleaned.length === 11) {
    return "0" + cleaned.slice(2);
  }
  return cleaned;
}

export function validateFullName(raw: string): string | null {
  const value = raw.trim();
  if (!value) return "Vui lòng nhập họ và tên.";
  if (value.length < 2) return "Họ và tên phải có ít nhất 2 ký tự.";
  if (value.length > 80) return "Họ và tên không được vượt quá 80 ký tự.";
  if (!/^[\p{L}\s'.-]+$/u.test(value)) {
    return "Họ và tên chỉ được chứa chữ cái và khoảng trắng.";
  }
  return null;
}

export function validateEmail(raw: string): string | null {
  const value = raw.trim().toLowerCase();
  if (!value) return "Vui lòng nhập địa chỉ email.";
  if (value.length > 254) return "Email quá dài.";
  const emailRegex = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
  if (!emailRegex.test(value)) {
    return "Email không đúng định dạng (ví dụ: ten@gmail.com).";
  }
  return null;
}

export function validatePhoneNumber(raw: string): string | null {
  const normalized = normalizeVietnamesePhone(raw);
  if (!normalized) return "Vui lòng nhập số điện thoại.";
  const vnPhoneRegex = /^0(3|5|7|8|9)[0-9]{8}$/;
  if (!vnPhoneRegex.test(normalized)) {
    return "Số điện thoại Việt Nam phải gồm 10 chữ số (đầu 03, 05, 07, 08, 09).";
  }
  return null;
}

export interface PasswordChecks {
  minLength: boolean;
  hasLower: boolean;
  hasUpper: boolean;
  hasDigit: boolean;
}

export function getPasswordChecks(password: string): PasswordChecks {
  return {
    minLength: password.length >= 8 && password.length <= 72,
    hasLower: /[a-z]/.test(password),
    hasUpper: /[A-Z]/.test(password),
    hasDigit: /[0-9]/.test(password),
  };
}

export function validatePassword(password: string): string | null {
  if (!password) return "Vui lòng nhập mật khẩu.";
  if (password.length < 8) return "Mật khẩu phải có ít nhất 8 ký tự.";
  if (password.length > 72) return "Mật khẩu không được vượt quá 72 ký tự.";
  if (!/[a-z]/.test(password)) return "Mật khẩu cần ít nhất 1 chữ thường.";
  if (!/[A-Z]/.test(password)) return "Mật khẩu cần ít nhất 1 chữ in hoa.";
  if (!/[0-9]/.test(password)) return "Mật khẩu cần ít nhất 1 chữ số.";
  return null;
}

export function validateRegistrationInput(input: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword?: string;
}): ValidationResult {
  const errors: Record<string, string> = {};

  const nameErr = validateFullName(input.fullName || "");
  if (nameErr) errors.fullName = nameErr;

  const emailErr = validateEmail(input.email || "");
  if (emailErr) errors.email = emailErr;

  const phoneErr = validatePhoneNumber(input.phone || "");
  if (phoneErr) errors.phone = phoneErr;

  const passErr = validatePassword(input.password || "");
  if (passErr) errors.password = passErr;

  if (
    typeof input.confirmPassword === "string" &&
    input.confirmPassword !== input.password
  ) {
    errors.confirmPassword = "Mật khẩu xác nhận không khớp.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validatePhoneListingInput(input: {
  title?: string;
  brand?: string;
  price?: number | string;
  tradeType?: string;
  condition?: string;
  status?: string;
}): ValidationResult {
  const errors: Record<string, string> = {};

  const title = (input.title || "").trim();
  if (!title) {
    errors.title = "Vui lòng nhập tên điện thoại.";
  } else if (title.length < 3 || title.length > 200) {
    errors.title = "Tên điện thoại phải từ 3 đến 200 ký tự.";
  }

  const brand = (input.brand || "").trim();
  if (!brand) {
    errors.brand = "Vui lòng chọn hoặc nhập hãng sản xuất.";
  }

  const priceNum = Number(input.price);
  if (!Number.isFinite(priceNum) || priceNum < 100000 || priceNum > 500000000) {
    errors.price = "Giá bán phải từ 100.000 VNĐ đến 500.000.000 VNĐ.";
  }

  const validTradeTypes: TradeType[] = ["sell", "trade", "both"];
  if (input.tradeType && !validTradeTypes.includes(input.tradeType as TradeType)) {
    errors.tradeType = "Loại giao dịch không hợp lệ.";
  }

  const validStatuses: PhoneStatus[] = ["available", "reserved", "sold"];
  if (input.status && !validStatuses.includes(input.status as PhoneStatus)) {
    errors.status = "Trạng thái không hợp lệ.";
  }

  if (!(input.condition || "").trim()) {
    errors.condition = "Vui lòng nhập tình trạng máy.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function formatVnd(amount: number): string {
  return new Intl.NumberFormat("vi-VN").format(Math.round(amount)) + " ₫";
}

export function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Vừa xong";
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} giờ trước`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay} ngày trước`;
  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatTimeShort(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}
