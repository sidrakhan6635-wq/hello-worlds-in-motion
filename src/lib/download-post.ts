import { getStatusTheme } from "./sample-assets";

function triggerDownload(href: string, filename: string) {
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export async function downloadPostMedia(params: {
  postId: string;
  postType: string;
  content: string;
  resolvedImageUrl: string | null;
  bgStyle?: string | null;
  authorName: string;
}): Promise<void> {
  if (params.resolvedImageUrl) {
    const res = await fetch(params.resolvedImageUrl);
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    triggerDownload(objectUrl, `hello-app-${params.postId.slice(0, 8)}.jpg`);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
    return;
  }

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

  const paragraphs = params.content.split("\n");
  const lines: string[] = [];
  for (const para of paragraphs) {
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
  const startY = 540 - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, idx) => {
    ctx.fillText(line, 540, startY + idx * lineHeight);
  });

  ctx.font = '600 28px "Outfit", sans-serif';
  ctx.globalAlpha = 0.85;
  ctx.fillText(`— ${params.authorName} • Hello App`, 540, 995);

  const dataUrl = canvas.toDataURL("image/png");
  triggerDownload(dataUrl, `hello-status-${params.postId.slice(0, 8)}.png`);
}