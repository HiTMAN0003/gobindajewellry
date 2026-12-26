import { saveMedia } from "@/lib/server/store";

function canvasToJpeg(img: CanvasImageSource, width: number, height: number, quality: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not read that photo.");
  ctx.fillStyle = "#111";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", quality);
}

function fit(w: number, h: number, max: number) {
  const scale = Math.min(1, max / Math.max(w, h, 1));
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
}

function makeThumb(source: CanvasImageSource, width: number, height: number) {
  try {
    const size = fit(width, height, 480);
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.drawImage(source, 0, 0, size.width, size.height);

    const result = canvas.toDataURL("image/webp", 0.68);
    if (!result.startsWith("data:image/webp;base64,") || result.length > 600_000) {
      return undefined;
    }
    return { dataUrl: result, width: size.width, height: size.height };
  } catch {
    return undefined;
  }
}

async function encodePhoto(file: File) {
  const bitmap =
    typeof createImageBitmap === "function"
      ? await createImageBitmap(file).catch(() => null)
      : null;
  const objectUrl = bitmap ? undefined : URL.createObjectURL(file);
  try {
    const source =
      bitmap ??
      (await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Could not open that photo. Try JPEG or PNG."));
        el.src = objectUrl!;
      }));
    const { width, height } = source;
    const a = fit(width, height, 1200);
    let dataUrl = canvasToJpeg(source, a.width, a.height, 0.72);
    if (dataUrl.length > 1_600_000) {
      const b = fit(width, height, 900);
      dataUrl = canvasToJpeg(source, b.width, b.height, 0.55);
    }
    return { dataUrl, thumb: makeThumb(source, width, height) };
  } finally {
    bitmap?.close();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadStudioPhoto(file: File, includeDimensions = false): Promise<string> {
  if (file.type && !file.type.startsWith("image/")) {
    throw new Error("Please choose a photo.");
  }
  const { dataUrl, thumb } = await encodePhoto(file);
  if (!dataUrl.startsWith("data:image/")) throw new Error("Could not read that photo.");
  const saved = await saveMedia({ data: { dataUrl, thumbDataUrl: thumb?.dataUrl } });
  if (!saved?.url) throw new Error("Could not store that photo.");
  return includeDimensions && thumb ? `${saved.url}?w=${thumb.width}&h=${thumb.height}` : saved.url;
}

export async function uploadStudioIcon(file: File): Promise<string> {
  if (file.type && !file.type.startsWith("image/"))
    throw new Error("Please choose a PNG or photo.");
  if (file.size > 1_400_000) throw new Error("That image is too large. Use a smaller PNG.");
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Could not read that image."));
    reader.readAsDataURL(file);
  });
  if (!dataUrl.startsWith("data:image/")) throw new Error("Could not read that image.");
  const saved = await saveMedia({ data: { dataUrl } });
  if (!saved?.url) throw new Error("Could not store that image.");
  return saved.url;
}
