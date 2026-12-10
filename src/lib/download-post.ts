import { getStatusTheme } from "./sample-assets";

export interface WatermarkedPostParams {
  postId: string;
  postType: string;
  content: string;
  resolvedImageUrl: string | null;
  bgStyle?: string | null;
  authorName: string;
}

function triggerDownload(href: string, filename: string) {
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export function downloadImageBlob(blob: Blob, filename: string) {
  const objectUrl = URL.createObjectURL(blob);
  triggerDownload(objectUrl, filename);
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawWatermarkBadge(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const scale = Math.min(1, Math.max(0.2, Math.min(width, height) / 1080));
  const badgeWidth = 390 * scale;
  const badgeHeight = 88 * scale;
  const margin = 28 * scale;
  const x = width - badgeWidth - margin;
  const y = height - badgeHeight - margin;

  ctx.save();
  roundedRect(ctx, x, y, badgeWidth, badgeHeight, 22 * scale);
  ctx.fillStyle = "rgba(15, 15, 15, 0.68)";
  ctx.fill();

  const logoSize = 54 * scale;
  const logoX = x + 17 * scale;
  const logoY = y + 17 * scale;
  roundedRect(ctx, logoX, logoY, logoSize, logoSize, 15 * scale);
  ctx.fillStyle = "#FF9E44";
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.98)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 ${34 * scale}px "Outfit", sans-serif`;
  ctx.fillText("H", logoX + logoSize / 2, logoY + logoSize / 2 + scale);

  ctx.textAlign = "left";
  ctx.font = `600 ${26 * scale}px "Outfit", "Noto Sans", sans-serif`;
  ctx.fillText("Shared via Hello App", x + 86 * scale, y + badgeHeight / 2 + scale);
  ctx.restore();
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Unable to generate image"));
    }, "image/png");
  });
}

async function imageBlobToCanvas(blob: Blob): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("Unable to generate image");
  }
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  return canvas;
}

function statusCanvas(params: WatermarkedPostParams): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to generate image");

  const theme = getStatusTheme(params.bgStyle);
  const grad = ctx.createLinearGradient(0, 0, 1080, 1080);
  grad.addColorStop(0, theme.canvasStops[0]);
  grad.addColorStop(1, theme.canvasStops[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1080);

  ctx.fillStyle = theme.canvasText;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '700 46px "Noto Sans", "Noto Sans Devanagari", sans-serif';

  const lines: string[] = [];
  for (const para of params.content.split("\n")) {
    const words = para.split(" ");
    let current = "";
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > 880 && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
  }

  const lineHeight = 68;
  const startY = 500 - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, index) => ctx.fillText(line, 540, startY + index * lineHeight));

  ctx.textAlign = "left";
  ctx.font = '600 28px "Outfit", sans-serif';
  ctx.globalAlpha = 0.85;
  ctx.fillText(`— ${params.authorName}`, 48, 1000, 540);
  ctx.globalAlpha = 1;
  return canvas;
}

export async function createWatermarkedPostImage(params: WatermarkedPostParams): Promise<Blob> {
  let canvas: HTMLCanvasElement;
  if (params.resolvedImageUrl) {
    const response = await fetch(params.resolvedImageUrl);
    if (!response.ok) throw new Error("Unable to load post image");
    canvas = await imageBlobToCanvas(await response.blob());
  } else {
    canvas = statusCanvas(params);
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to generate image");
  drawWatermarkBadge(ctx, canvas.width, canvas.height);
  return canvasToBlob(canvas);
}

export async function downloadPostMedia(params: WatermarkedPostParams): Promise<void> {
  const blob = await createWatermarkedPostImage(params);
  const prefix = params.resolvedImageUrl ? "hello-app" : "hello-status";
  downloadImageBlob(blob, `${prefix}-${params.postId.slice(0, 8)}.png`);
}
