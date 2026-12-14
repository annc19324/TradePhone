export interface UploadedImageResult {
  id: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
}

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // Keep under Vercel 4.5MB serverless limit

async function compressPass(
  file: File,
  maxDim: number,
  quality: number
): Promise<File> {
  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob || (blob.size >= file.size && file.size <= MAX_UPLOAD_BYTES)) {
            resolve(file);
            return;
          }
          const ext = blob.type === "image/webp" ? "webp" : "jpg";
          const compressed = new File(
            [blob],
            file.name.replace(/\.[^.]+$/, "") + "." + ext,
            { type: blob.type }
          );
          resolve(compressed);
        },
        "image/webp",
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

async function compressImageIfNeeded(file: File): Promise<File> {
  if (file.type === "image/gif" || file.size <= 450 * 1024) {
    return file;
  }

  let prepared = await compressPass(file, 1600, 0.84);
  if (prepared.size > 3.8 * 1024 * 1024) {
    prepared = await compressPass(prepared, 1280, 0.68);
  }
  return prepared;
}

export async function uploadImageFile(
  file: File
): Promise<UploadedImageResult> {
  const prepared = await compressImageIfNeeded(file);
  if (prepared.size > MAX_UPLOAD_BYTES) {
    throw new Error("Ảnh quá lớn (vượt quá 4MB sau khi nén). Vui lòng chọn ảnh nhẹ hơn.");
  }

  const formData = new FormData();
  formData.append("file", prepared);

  const res = await fetch("/api/images/upload", {
    method: "POST",
    body: formData,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Không thể tải ảnh lên.");
  }

  return data as UploadedImageResult;
}
