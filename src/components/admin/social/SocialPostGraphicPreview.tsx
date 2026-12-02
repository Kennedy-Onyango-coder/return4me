import { useEffect, useRef } from 'react';
import type { SocialPublicationTemplateData } from '../../../services/social';

interface Props {
  token: string;
  imageProxyUrl?: string | null;
  template: SocialPublicationTemplateData;
  onReady: (dataUrl: string) => void;
  onError: (message: string) => void;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('A required image asset could not be loaded.'));
    image.src = src;
  });
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawCover(ctx: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, width: number, height: number, blur: boolean) {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  const sx = (image.naturalWidth - sourceWidth) / 2;
  const sy = (image.naturalHeight - sourceHeight) / 2;
  ctx.save();
  ctx.beginPath();
  roundedRect(ctx, x, y, width, height, 18);
  ctx.clip();
  if (blur) ctx.filter = 'blur(5px)';
  ctx.drawImage(image, sx, sy, sourceWidth, sourceHeight, x, y, width, height);
  ctx.filter = 'none';
  if (blur) {
    ctx.fillStyle = 'rgba(5, 79, 49, 0.12)';
    ctx.fillRect(x, y, width, height);
  }
  ctx.restore();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number, maxLines = 2): number {
  const words = text.split(/\s+/).filter(Boolean);
  let line = '';
  let lines = 0;
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight, maxWidth);
      lines += 1;
      line = word;
      if (lines >= maxLines - 1) break;
    } else {
      line = candidate;
    }
  }
  if (line && lines < maxLines) {
    const remainingWords = words.slice(Math.max(0, words.indexOf(line.split(' ')[0])));
    const full = remainingWords.join(' ');
    const finalLine = ctx.measureText(full).width > maxWidth ? `${line.slice(0, Math.max(0, line.length - 1))}…` : line;
    ctx.fillText(finalLine, x, y + lines * lineHeight, maxWidth);
    lines += 1;
  }
  return lines;
}

function drawField(ctx: CanvasRenderingContext2D, label: string, value: string | null | undefined, x: number, y: number, width: number): number {
  if (!value) return y;
  ctx.fillStyle = '#647267';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillText(label.toUpperCase(), x, y);
  ctx.fillStyle = '#183B29';
  ctx.font = 'bold 22px Arial, sans-serif';
  const lines = wrapText(ctx, value, x, y + 30, width, 27, 2);
  return y + 30 + Math.max(1, lines) * 27 + 18;
}

function drawCard(canvas: HTMLCanvasElement, template: SocialPublicationTemplateData, photo: HTMLImageElement | null, logo: HTMLImageElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('The social post graphic could not be rendered.');
  canvas.width = 1200;
  canvas.height = 1200;
  ctx.fillStyle = '#F5F4EF';
  ctx.fillRect(0, 0, 1200, 1200);

  roundedRect(ctx, 34, 34, 1132, 1132, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  ctx.save();
  roundedRect(ctx, 34, 34, 1132, 252, 28);
  ctx.clip();
  ctx.fillStyle = '#054F31';
  ctx.fillRect(34, 34, 1132, 252);
  ctx.restore();

  ctx.fillStyle = '#FFFFFF';
  roundedRect(ctx, 72, 68, 228, 74, 10);
  ctx.fill();
  const logoScale = Math.min(204 / logo.naturalWidth, 58 / logo.naturalHeight);
  const logoWidth = logo.naturalWidth * logoScale;
  const logoHeight = logo.naturalHeight * logoScale;
  ctx.drawImage(logo, 84, 76 + (58 - logoHeight) / 2, logoWidth, logoHeight);

  const badge = template.sensitivity === 'sensitive_document'
    ? 'SENSITIVE DOCUMENT'
    : template.sensitivity === 'sensitive_item'
      ? 'PROTECTED ITEM'
      : template.status === 'LOST' ? 'LOST PROPERTY' : 'FOUND PROPERTY';
  ctx.fillStyle = '#F1D18A';
  roundedRect(ctx, 824, 82, 302, 46, 23);
  ctx.fill();
  ctx.fillStyle = '#183B29';
  ctx.font = 'bold 17px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(badge, 975, 112);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 48px Arial, sans-serif';
  wrapText(ctx, template.title.toUpperCase(), 72, 204, 1045, 54, 1);
  ctx.fillStyle = '#DCE9E0';
  ctx.font = '22px Arial, sans-serif';
  ctx.fillText('A coordinated way to reconnect lost and found property.', 72, 250);

  const photoX = 72;
  const photoY = 324;
  const photoW = 472;
  const photoH = 468;
  if (photo) {
    drawCover(ctx, photo, photoX, photoY, photoW, photoH, template.sensitivity !== 'ordinary_item');
  } else {
    roundedRect(ctx, photoX, photoY, photoW, photoH, 18);
    ctx.fillStyle = '#E8EBE5';
    ctx.fill();
    ctx.fillStyle = '#315B45';
    ctx.textAlign = 'center';
    ctx.font = 'bold 25px Arial, sans-serif';
    ctx.fillText('RETURN4ME', photoX + photoW / 2, photoY + photoH / 2 - 12);
    ctx.font = '18px Arial, sans-serif';
    ctx.fillText('Protected recovery notice', photoX + photoW / 2, photoY + photoH / 2 + 24);
    ctx.textAlign = 'left';
  }

  roundedRect(ctx, 572, 324, 556, 468, 18);
  ctx.fillStyle = '#F8F9F6';
  ctx.fill();
  ctx.strokeStyle = '#DDE3DC';
  ctx.lineWidth = 2;
  ctx.stroke();

  let y = 370;
  ctx.fillStyle = '#647267';
  ctx.font = 'bold 17px Arial, sans-serif';
  ctx.fillText(template.category.toUpperCase(), 610, y);
  y += 46;
  if (template.itemName) {
    ctx.fillStyle = '#183B29';
    ctx.font = 'bold 30px Arial, sans-serif';
    const lines = wrapText(ctx, template.itemName, 610, y, 474, 36, 2);
    y += lines * 36 + 12;
  }
  if (template.description && template.sensitivity === 'ordinary_item') {
    ctx.fillStyle = '#53665A';
    ctx.font = '19px Arial, sans-serif';
    const lines = wrapText(ctx, template.description, 610, y, 474, 26, 2);
    y += lines * 26 + 14;
  }
  if (template.maskedName) y = drawField(ctx, 'Name', template.maskedName, 610, y, 474);
  if (template.maskedNumber) y = drawField(ctx, 'ID / serial clue', template.maskedNumber, 610, y, 474);
  y = drawField(ctx, template.status === 'LOST' ? 'Date reported' : 'Date found', template.foundDate || 'Not recorded', 610, y, 474);
  y = drawField(ctx, template.status === 'LOST' ? 'Last seen area' : 'Where found', template.location || 'Location not recorded', 610, y, 474);
  y = drawField(ctx, 'Time reported', template.timeReported ? `${template.timeReported} EAT` : 'Not recorded', 610, y, 474);
  if (template.heldByAgent) y = drawField(ctx, 'Held by', template.heldByAgent, 610, y, 474);
  drawField(ctx, 'Reference', template.referenceId, 610, y, 474);

  const footerY = 850;
  ctx.fillStyle = '#054F31';
  roundedRect(ctx, 72, footerY, 1056, 270, 18);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(template.status === 'LOST' ? 'VIEW THE LOST ITEM REPORT' : 'CHECK DETAILS SECURELY', 600, footerY + 76);
  ctx.font = '22px Arial, sans-serif';
  ctx.fillStyle = '#DCE9E0';
  ctx.fillText('Continue through the secure Return4me claim process.', 600, footerY + 122);
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('return4me.co.ke', 600, footerY + 188);
  ctx.font = '16px Arial, sans-serif';
  ctx.fillStyle = '#DCE9E0';
  ctx.fillText(template.sensitivity === 'ordinary_item'
    ? 'Original item photo approved for public recognition'
    : 'Original image and full identity details remain protected', 600, footerY + 226);
  ctx.textAlign = 'left';
}

export default function SocialPostGraphicPreview({ token, imageProxyUrl, template, onReady, onError }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    const render = async () => {
      try {
        onError('');
        const logo = await loadImage('/assets/logo_wordmark_white_bg.jpg');
        let photo: HTMLImageElement | null = null;
        if (imageProxyUrl) {
          const response = await fetch(imageProxyUrl, { headers: { Authorization: `Bearer ${token}` } });
          if (!response.ok) throw new Error('The approved item preview could not be loaded for the social graphic.');
          objectUrl = URL.createObjectURL(await response.blob());
          photo = await loadImage(objectUrl);
        }
        if (cancelled) return;
        const canvas = canvasRef.current;
        if (!canvas) throw new Error('The social graphic preview is unavailable.');
        drawCard(canvas, template, photo, logo);
        const dataUrl = canvas.toDataURL('image/png');
        if (!dataUrl.startsWith('data:image/png;base64,')) throw new Error('The social graphic could not be exported.');
        onReady(dataUrl);
      } catch (error) {
        if (!cancelled) onError(error instanceof Error ? error.message : 'The social graphic could not be rendered.');
      }
    };
    void render();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [token, imageProxyUrl, template, onReady, onError]);

  return (
    <div className="space-y-2">
      <div className="overflow-hidden rounded-xl border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-2">
        <canvas ref={canvasRef} width={1200} height={1200} aria-label="Return4me branded social post graphic preview" className="mx-auto block h-auto w-full max-w-[560px]" />
      </div>
      <p className="text-center text-xs text-[var(--appearance-text-muted)]">1200 × 1200 branded post graphic · Actual approved image and caption are sent to the selected platform.</p>
    </div>
  );
}
