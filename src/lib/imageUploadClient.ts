export interface UploadedImageResult {
  id: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
}

async function compressImageIfNeeded(file: File): Promise<File> {
  if (file.type === "image/gif" || file.size <= 450 * 1024) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1600;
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
          if (!blob || blob.size >= file.size) {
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
        0.84
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export async function uploadImageFile(
  file: File
): Promise<UploadedImageResult> {
  const prepared = await compressImageIfNeeded(file);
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
