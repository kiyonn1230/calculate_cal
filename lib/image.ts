// Client-side image helpers: downscale large photos before upload so the
// base64 payload stays small and the API call is fast.

export interface PreparedImage {
  /** Full-size (downscaled) JPEG data URL — sent to the analyze API. */
  dataUrl: string;
  /** Small thumbnail data URL — stored with the saved meal. */
  thumbnail: string;
  mediaType: "image/jpeg";
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("画像の読み込みに失敗しました。"));
    img.src = src;
  });
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("ファイルの読み込みに失敗しました。"));
    reader.readAsDataURL(file);
  });
}

function drawScaled(img: HTMLImageElement, maxEdge: number, quality: number): string {
  const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("画像の処理に失敗しました。");
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL("image/jpeg", quality);
}

/**
 * Read a user-selected image file, downscale it for upload, and produce a
 * small thumbnail for the saved record.
 */
export async function prepareImage(file: File): Promise<PreparedImage> {
  const original = await fileToDataUrl(file);
  const img = await loadImage(original);
  const dataUrl = drawScaled(img, 1024, 0.82);
  const thumbnail = drawScaled(img, 256, 0.7);
  return { dataUrl, thumbnail, mediaType: "image/jpeg" };
}
