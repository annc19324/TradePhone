"use client";

import { useRef, useState } from "react";
import { uploadImageFile } from "@/lib/imageUploadClient";

export interface DraftImageItem {
  imageId: string;
  url: string;
}

interface ImageUploaderProps {
  images: DraftImageItem[];
  coverImageId: string | null;
  onChange: (images: DraftImageItem[], coverImageId: string | null) => void;
}

export function ImageUploader({
  images,
  coverImageId,
  onChange,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).filter((f) =>
      f.type.startsWith("image/")
    );
    if (files.length === 0) {
      setError("Vui lòng chọn tệp hình ảnh hợp lệ.");
      return;
    }

    setError(null);
    setUploadingCount(files.length);

    const uploaded: DraftImageItem[] = [];
    for (const file of files) {
      try {
        const res = await uploadImageFile(file);
        uploaded.push({ imageId: res.id, url: res.url });
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Một số ảnh tải lên thất bại."
        );
      } finally {
        setUploadingCount((c) => Math.max(0, c - 1));
      }
    }

    if (uploaded.length > 0) {
      const nextImages = [...images, ...uploaded];
      const nextCover = coverImageId || nextImages[0]?.imageId || null;
      onChange(nextImages, nextCover);
    }
  };

  const handleRemove = (imageId: string) => {
    const next = images.filter((img) => img.imageId !== imageId);
    const nextCover =
      coverImageId === imageId ? next[0]?.imageId || null : coverImageId;
    onChange(next, nextCover);
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next, coverImageId);
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
        className="hidden"
      />

      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
          dragging
            ? "border-sky-500 bg-sky-50"
            : "border-slate-300 bg-slate-50 hover:border-sky-400 hover:bg-sky-50/40"
        }`}
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-950 text-sky-400">
          <i
            className={`fa-solid ${
              uploadingCount > 0 ? "fa-spinner fa-spin" : "fa-cloud-arrow-up"
            } text-base`}
            aria-hidden="true"
          />
        </span>
        <p className="mt-2.5 text-sm font-semibold text-slate-800">
          {uploadingCount > 0
            ? `Đang tải lên ${uploadingCount} ảnh...`
            : "Nhấn để chọn hoặc kéo thả nhiều ảnh điện thoại"}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Hỗ trợ JPG, PNG, WebP (tự động nén tối ưu tốc độ tải, tối đa 5MB/ảnh)
        </p>
      </div>

      {error && (
        <p className="mt-2 text-xs font-medium text-rose-600">
          <i className="fa-solid fa-circle-exclamation mr-1" aria-hidden="true" />
          {error}
        </p>
      )}

      {images.length > 0 && (
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.map((img, idx) => {
            const isCover = img.imageId === coverImageId;
            return (
              <div
                key={img.imageId}
                className={`group relative overflow-hidden rounded-xl border-2 bg-slate-100 ${
                  isCover ? "border-sky-500" : "border-slate-200"
                }`}
              >
                <div className="aspect-square">
                  <img
                    src={img.url}
                    alt={`Ảnh ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </div>

                {isCover && (
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-sky-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                    <i className="fa-solid fa-star text-[9px]" aria-hidden="true" />
                    Ảnh bìa
                  </span>
                )}

                <div className="flex items-center justify-between border-t border-slate-200 bg-white px-2 py-1.5">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleMove(idx, -1)}
                      disabled={idx === 0}
                      title="Di chuyển trái"
                      className="flex h-6 w-6 cursor-pointer items-center justify-center rounded bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-35"
                    >
                      <i className="fa-solid fa-chevron-left text-[10px]" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, 1)}
                      disabled={idx === images.length - 1}
                      title="Di chuyển phải"
                      className="flex h-6 w-6 cursor-pointer items-center justify-center rounded bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-35"
                    >
                      <i className="fa-solid fa-chevron-right text-[10px]" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    {!isCover && (
                      <button
                        type="button"
                        onClick={() => onChange(images, img.imageId)}
                        title="Đặt làm ảnh bìa"
                        className="flex h-6 w-6 cursor-pointer items-center justify-center rounded bg-sky-50 text-sky-600 hover:bg-sky-100"
                      >
                        <i className="fa-solid fa-star text-[10px]" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemove(img.imageId)}
                      title="Xóa ảnh"
                      className="flex h-6 w-6 cursor-pointer items-center justify-center rounded bg-rose-50 text-rose-600 hover:bg-rose-100"
                    >
                      <i className="fa-solid fa-trash text-[10px]" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
