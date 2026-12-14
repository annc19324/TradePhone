"use client";

import { useState } from "react";
import type { PhoneListing, PhoneStatus, TradeType } from "@/lib/types";
import {
  formatVnd,
  PHONE_BRANDS,
  PHONE_CONDITIONS,
  validatePhoneListingInput,
} from "@/lib/validation";
import { ImageUploader, type DraftImageItem } from "./ImageUploader";

interface PhoneFormModalProps {
  initialPhone: PhoneListing | null;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
}

export function PhoneFormModal({
  initialPhone,
  onClose,
  onSaved,
}: PhoneFormModalProps) {
  const isEditing = Boolean(initialPhone);

  const [title, setTitle] = useState(initialPhone?.title || "");
  const [brand, setBrand] = useState(initialPhone?.brand || "Apple");
  const [price, setPrice] = useState(
    initialPhone ? String(initialPhone.price) : ""
  );
  const [tradeType, setTradeType] = useState<TradeType>(
    initialPhone?.tradeType || "both"
  );
  const [tradeNote, setTradeNote] = useState(initialPhone?.tradeNote || "");
  const [condition, setCondition] = useState(
    initialPhone?.condition || "Likenew 99%"
  );
  const [storage, setStorage] = useState(initialPhone?.storage || "");
  const [ram, setRam] = useState(initialPhone?.ram || "");
  const [color, setColor] = useState(initialPhone?.color || "");
  const [batteryHealth, setBatteryHealth] = useState(
    initialPhone?.batteryHealth || ""
  );
  const [warranty, setWarranty] = useState(initialPhone?.warranty || "");
  const [accessories, setAccessories] = useState(
    initialPhone?.accessories || ""
  );
  const [status, setStatus] = useState<PhoneStatus>(
    initialPhone?.status || "available"
  );
  const [featured, setFeatured] = useState(Boolean(initialPhone?.featured));
  const [description, setDescription] = useState(
    initialPhone?.description || ""
  );

  const [images, setImages] = useState<DraftImageItem[]>(
    initialPhone?.images.map((img) => ({
      imageId: img.imageId,
      url: img.url,
    })) || []
  );
  const [coverImageId, setCoverImageId] = useState<string | null>(
    initialPhone?.images.find((i) => i.isCover)?.imageId ||
      initialPhone?.images[0]?.imageId ||
      null
  );

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const numericPrice = Number(price.replace(/[^\d]/g, ""));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const validation = validatePhoneListingInput({
      title,
      brand,
      price: numericPrice,
      tradeType,
      condition,
      status,
    });

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      setFormError("Vui lòng kiểm tra các trường thông tin bắt buộc.");
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const endpoint = isEditing
        ? `/api/admin/phones/${initialPhone!.id}`
        : "/api/admin/phones";
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          brand: brand.trim(),
          price: numericPrice,
          tradeType,
          tradeNote: tradeNote.trim() || null,
          condition: condition.trim(),
          storage: storage.trim() || null,
          ram: ram.trim() || null,
          color: color.trim() || null,
          batteryHealth: batteryHealth.trim() || null,
          warranty: warranty.trim() || null,
          accessories: accessories.trim() || null,
          description: description.trim() || null,
          status,
          featured,
          imageIds: images.map((i) => i.imageId),
          coverImageId,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.errors) setFieldErrors(data.errors);
        setFormError(data.error || "Lưu sản phẩm thất bại.");
        return;
      }

      await onSaved();
      onClose();
    } catch {
      setFormError("Lỗi kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/70 p-4 py-8 backdrop-blur-xs">
      <div className="w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-950 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/20 text-sky-400">
              <i
                className={`fa-solid ${isEditing ? "fa-pen-to-square" : "fa-plus"} text-sm`}
                aria-hidden="true"
              />
            </span>
            <div>
              <h2 className="text-base font-bold">
                {isEditing ? "Chỉnh sửa thông tin điện thoại" : "Đăng điện thoại mới"}
              </h2>
              <p className="text-xs text-slate-400">
                Tải ảnh thực tế và điền đầy đủ thông số kỹ thuật
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng biểu mẫu"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 p-6" noValidate>
          {formError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              <i className="fa-solid fa-circle-exclamation mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          {/* Photos */}
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-700">
              <i className="fa-solid fa-camera mr-1.5 text-sky-600" aria-hidden="true" />
              Hình ảnh điện thoại ({images.length})
            </label>
            <ImageUploader
              images={images}
              coverImageId={coverImageId}
              onChange={(nextImages, nextCover) => {
                setImages(nextImages);
                setCoverImageId(nextCover);
              }}
            />
          </div>

          {/* Basic Info */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Tên điện thoại <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ví dụ: iPhone 15 Pro Max 256GB Titan Tự Nhiên VN/A"
                className={`w-full rounded-xl border bg-slate-50 px-3.5 py-2.5 text-sm text-slate-950 outline-none focus:bg-white ${
                  fieldErrors.title
                    ? "border-rose-400 focus:border-rose-500"
                    : "border-slate-200 focus:border-sky-500"
                }`}
              />
              {fieldErrors.title && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.title}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Hãng sản xuất <span className="text-rose-500">*</span>
              </label>
              <select
                value={
                  (PHONE_BRANDS as readonly string[]).includes(brand)
                    ? brand
                    : "Khác"
                }
                onChange={(e) => setBrand(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-950 outline-none focus:border-sky-500 focus:bg-white"
              >
                {PHONE_BRANDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Giá bán (VNĐ) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={price}
                onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ""))}
                placeholder="24500000"
                className={`w-full rounded-xl border bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-950 outline-none focus:bg-white ${
                  fieldErrors.price
                    ? "border-rose-400 focus:border-rose-500"
                    : "border-slate-200 focus:border-sky-500"
                }`}
              />
              {numericPrice > 0 && (
                <p className="mt-1 font-mono text-xs font-semibold text-sky-700">
                  Hiển thị: {formatVnd(numericPrice)}
                </p>
              )}
              {fieldErrors.price && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.price}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Hình thức giao dịch
              </label>
              <select
                value={tradeType}
                onChange={(e) => setTradeType(e.target.value as TradeType)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-950 outline-none focus:border-sky-500 focus:bg-white"
              >
                <option value="both">Bán &amp; Thu cũ đổi mới (Trade-in)</option>
                <option value="trade">Chỉ Trade-in / Đổi máy</option>
                <option value="sell">Chỉ bán thẳng</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Tình trạng máy <span className="text-rose-500">*</span>
              </label>
              <select
                value={
                  (PHONE_CONDITIONS as readonly string[]).includes(condition)
                    ? condition
                    : PHONE_CONDITIONS[1]
                }
                onChange={(e) => setCondition(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-950 outline-none focus:border-sky-500 focus:bg-white"
              >
                {PHONE_CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Ưu đãi / Ghi chú Trade-in
              </label>
              <input
                type="text"
                value={tradeNote}
                onChange={(e) => setTradeNote(e.target.value)}
                placeholder="Ví dụ: Trợ giá thu cũ lên đời đến 2.000.000đ, nhận mọi dòng iPhone/Samsung"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-950 outline-none focus:border-sky-500 focus:bg-white"
              />
            </div>
          </div>

          {/* Tech Specs */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-700">
              <i className="fa-solid fa-microchip mr-1.5 text-sky-600" aria-hidden="true" />
              Thông số kỹ thuật
            </h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Dung lượng bộ nhớ
                </label>
                <input
                  type="text"
                  value={storage}
                  onChange={(e) => setStorage(e.target.value)}
                  placeholder="256GB"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-950 outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  RAM
                </label>
                <input
                  type="text"
                  value={ram}
                  onChange={(e) => setRam(e.target.value)}
                  placeholder="8GB / 12GB"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-950 outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Màu sắc
                </label>
                <input
                  type="text"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  placeholder="Titan Tự Nhiên"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-950 outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Tình trạng Pin
                </label>
                <input
                  type="text"
                  value={batteryHealth}
                  onChange={(e) => setBatteryHealth(e.target.value)}
                  placeholder="96% (Sạc 120 lần)"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-950 outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Bảo hành
                </label>
                <input
                  type="text"
                  value={warranty}
                  onChange={(e) => setWarranty(e.target.value)}
                  placeholder="6 tháng lỗi 1 đổi 1"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-950 outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Phụ kiện đi kèm
                </label>
                <input
                  type="text"
                  value={accessories}
                  onChange={(e) => setAccessories(e.target.value)}
                  placeholder="Fullbox, cáp zin, ốp lưng"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-950 outline-none focus:border-sky-500"
                />
              </div>
            </div>
          </div>

          {/* Status & Featured */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Trạng thái kho
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PhoneStatus)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-950 outline-none focus:border-sky-500 focus:bg-white"
              >
                <option value="available">Còn hàng</option>
                <option value="reserved">Đang giao dịch</option>
                <option value="sold">Đã bán</option>
              </select>
            </div>

            <div className="flex items-end">
              <label className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="h-4 w-4 accent-sky-600"
                />
                <span className="text-sm font-medium text-slate-800">
                  <i className="fa-solid fa-bolt mr-1.5 text-sky-600" aria-hidden="true" />
                  Ghim máy nổi bật lên đầu
                </span>
              </label>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Mô tả chi tiết tình trạng máy
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả kỹ ngoại hình, màn hình, zin áp suất, nguồn gốc xuất xứ, chính sách thu cũ đổi mới..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-950 outline-none focus:border-sky-500 focus:bg-white"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-600 disabled:opacity-60"
            >
              <i
                className={`fa-solid ${
                  submitting ? "fa-spinner fa-spin" : "fa-floppy-disk"
                } text-xs`}
                aria-hidden="true"
              />
              <span>
                {submitting
                  ? "Đang lưu..."
                  : isEditing
                  ? "Lưu thay đổi"
                  : "Đăng lên kho máy"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
