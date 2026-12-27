import { ModuleMarketingVideo } from '../../data/moduleMarketingVideos';

function pickSupportedWebmMime(): string | null {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') return null;
  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return null;
}

export function canExportWebmVideo(): boolean {
  return (
    typeof document !== 'undefined' &&
    typeof HTMLCanvasElement !== 'undefined' &&
    'captureStream' in HTMLCanvasElement.prototype &&
    pickSupportedWebmMime() !== null
  );
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function exportModuleVideoWebm(
  video: ModuleMarketingVideo,
  onProgress?: (pct: number) => void
): Promise<Blob> {
  const mimeType = pickSupportedWebmMime();
  if (!mimeType) {
    throw new Error('Browser does not support WebM video recording.');
  }

  const width = 1280;
  const height = 720;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to initialize canvas rendering context.');

  const sceneDurationMs = 3500;
  const totalDurationMs = sceneDurationMs * video.scenes.length;
  const fps = 30;
  const stream = canvas.captureStream(fps);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 3_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const donePromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType }));
    };
    recorder.onerror = (ev) => {
      reject(ev instanceof ErrorEvent ? ev.error : new Error('Video export failed.'));
    };
  });

  recorder.start();
  const startTs = performance.now();

  await new Promise<void>((resolve) => {
    function renderFrame(now: number) {
      if (!ctx) {
        resolve();
        return;
      }
      const elapsed = now - startTs;
      const clamped = Math.min(elapsed, totalDurationMs);
      const sceneIndex = Math.min(
        video.scenes.length - 1,
        Math.floor(clamped / sceneDurationMs)
      );
      const sceneElapsed = clamped - sceneIndex * sceneDurationMs;
      const sceneT = Math.min(1, sceneElapsed / sceneDurationMs);
      const scene = video.scenes[sceneIndex];

      // Smooth fade-in and slide easing
      const easeIn = Math.min(1, sceneElapsed / 520);
      const smooth = 1 - Math.pow(1 - easeIn, 3);
      const slideY = (1 - smooth) * 24;

      // Dark studio gradient background
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#0b1220');
      grad.addColorStop(0.55, '#0f172a');
      grad.addColorStop(1, '#111827');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Subtle architectural grid
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < width; gx += 64) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }
      for (let gy = 0; gy < height; gy += 64) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      // Soft ambient accent wash in top-right
      const rad = ctx.createRadialGradient(width - 180, 120, 40, width - 180, 120, 460);
      rad.addColorStop(0, `${video.accentHex}38`);
      rad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, width, height);

      // Top bar
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 22px system-ui, -apple-system, sans-serif';
      ctx.fillText('Davi Portfolio Ecosystem', 64, 64);

      ctx.fillStyle = 'rgba(203, 213, 225, 0.85)';
      ctx.font = '500 18px system-ui, -apple-system, sans-serif';
      ctx.fillText(`${video.number} ${video.shortName} · All-Inclusive Suite`, 245, 64);

      const secCur = Math.floor(clamped / 1000);
      const secTot = Math.floor(totalDurationMs / 1000);
      ctx.textAlign = 'right';
      ctx.font = '500 18px ui-monospace, SFMono-Regular, monospace';
      ctx.fillStyle = 'rgba(203, 213, 225, 0.85)';
      ctx.fillText(
        `0:${String(secCur).padStart(2, '0')} / 0:${String(secTot).padStart(2, '0')}`,
        width - 64,
        64
      );
      ctx.textAlign = 'left';

      // Left column: Kicker, headline, caption, animated checklist
      ctx.save();
      ctx.globalAlpha = smooth;

      ctx.fillStyle = '#93c5fd';
      ctx.font = '600 18px system-ui, -apple-system, sans-serif';
      ctx.fillText(scene.kicker, 64, 152 + slideY);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 44px system-ui, -apple-system, sans-serif';
      const titleLines = wrapLines(ctx, scene.title, 620, 3);
      titleLines.forEach((line, i) => {
        ctx.fillText(line, 64, 214 + slideY + i * 54);
      });

      const afterTitleY = 214 + slideY + titleLines.length * 54 + 14;
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '400 22px system-ui, -apple-system, sans-serif';
      const capLines = wrapLines(ctx, scene.caption, 600, 3);
      capLines.forEach((line, i) => {
        ctx.fillText(line, 64, afterTitleY + i * 32);
      });

      // Highlight workflow rows
      const listStartY = afterTitleY + capLines.length * 32 + 34;
      scene.highlightPoints.forEach((pt, idx) => {
        const itemDelay = 300 + idx * 320;
        const itemAlpha = Math.max(0, Math.min(1, (sceneElapsed - itemDelay) / 360));
        if (itemAlpha <= 0) return;
        ctx.save();
        ctx.globalAlpha = itemAlpha;
        const rowY = listStartY + idx * 48;
        ctx.fillStyle = video.accentHex;
        drawRoundedRect(ctx, 64, rowY - 14, 10, 10, 3);
        ctx.fill();
        ctx.fillStyle = '#f1f5f9';
        ctx.font = '500 20px system-ui, -apple-system, sans-serif';
        ctx.fillText(pt, 88, rowY);
        ctx.restore();
      });

      // Right column: Simulated UI dashboard frame
      const panelX = 720;
      const panelY = 126 + slideY * 0.6;
      const panelW = 496;
      const panelH = 446;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      drawRoundedRect(ctx, panelX, panelY, panelW, panelH, 16);
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Panel header
      ctx.fillStyle = 'rgba(30, 41, 59, 0.85)';
      drawRoundedRect(ctx, panelX + 20, panelY + 20, panelW - 40, 44, 10);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 16px system-ui, -apple-system, sans-serif';
      ctx.fillText(`Scene ${scene.index} ${scene.shortLabel}`, panelX + 36, panelY + 48);

      // Metric cards inside panel
      scene.metrics.forEach((m, idx) => {
        const cardDelay = 160 + idx * 240;
        const cardAlpha = Math.max(0, Math.min(1, (sceneElapsed - cardDelay) / 380));
        const cardY = panelY + 86 + idx * 96;
        ctx.save();
        ctx.globalAlpha = cardAlpha;
        ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
        drawRoundedRect(ctx, panelX + 20, cardY, panelW - 40, 80, 12);
        ctx.fill();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = '#94a3b8';
        ctx.font = '500 15px system-ui, -apple-system, sans-serif';
        ctx.fillText(m.label, panelX + 40, cardY + 30);

        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 28px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(m.value, panelX + 40, cardY + 64);

        if (m.delta) {
          ctx.textAlign = 'right';
          ctx.fillStyle = '#6ee7b7';
          ctx.font = '600 16px system-ui, -apple-system, sans-serif';
          ctx.fillText(m.delta, panelX + panelW - 40, cardY + 56);
          ctx.textAlign = 'left';
        }
        ctx.restore();
      });

      // Animated progress track inside panel footer
      ctx.fillStyle = 'rgba(51, 65, 85, 0.9)';
      drawRoundedRect(ctx, panelX + 20, panelY + panelH - 52, panelW - 40, 10, 5);
      ctx.fill();
      ctx.fillStyle = video.accentHex;
      drawRoundedRect(
        ctx,
        panelX + 20,
        panelY + panelH - 52,
        Math.max(12, (panelW - 40) * Math.min(1, sceneT * 1.05)),
        10,
        5
      );
      ctx.fill();

      ctx.restore();

      // Bottom bar: CTA + 4-segment timeline
      ctx.fillStyle = 'rgba(226, 232, 240, 0.9)';
      ctx.font = '500 17px system-ui, -apple-system, sans-serif';
      ctx.fillText(
        'Purchase & Own OR Online Cloud · All 6 Modules Included · Talk to Sales',
        64,
        height - 62
      );

      const segGap = 12;
      const totalBarW = width - 128;
      const segW = (totalBarW - segGap * (video.scenes.length - 1)) / video.scenes.length;
      video.scenes.forEach((_, idx) => {
        const sx = 64 + idx * (segW + segGap);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        drawRoundedRect(ctx, sx, height - 38, segW, 6, 3);
        ctx.fill();

        const fillFrac = idx < sceneIndex ? 1 : idx === sceneIndex ? sceneT : 0;
        if (fillFrac > 0) {
          ctx.fillStyle = idx === sceneIndex ? video.accentHex : '#ffffff';
          drawRoundedRect(ctx, sx, height - 38, segW * fillFrac, 6, 3);
          ctx.fill();
        }
      });

      onProgress?.(Math.min(100, Math.round((clamped / totalDurationMs) * 100)));

      if (elapsed < totalDurationMs) {
        requestAnimationFrame(renderFrame);
      } else {
        resolve();
      }
    }
    requestAnimationFrame(renderFrame);
  });

  recorder.stop();
  const blob = await donePromise;
  stream.getTracks().forEach((t) => t.stop());
  return blob;
}
