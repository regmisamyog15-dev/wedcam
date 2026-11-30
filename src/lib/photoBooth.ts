// Client-side 4-Shot Photo Booth Strip Compositor (inspired by POV / Lense wedding booths)
// Captures 4 frames from the live video stream and renders a classic vertical print strip with zero server CPU cost.

export async function capturePhotoBoothStrip(
  video: HTMLVideoElement | null,
  footerTitle = 'WEDDING PHOTO BOOTH',
  onFrameCount?: (shotIndex: number) => void
): Promise<{ blob: Blob; thumbDataUrl: string }> {
  const frameW = 640;
  const frameH = 480;
  const pad = 32;
  const footerH = 120;
  const stripW = frameW + pad * 2;
  const stripH = pad + 4 * (frameH + 20) + footerH;

  const stripCanvas = document.createElement('canvas');
  stripCanvas.width = stripW;
  stripCanvas.height = stripH;
  const ctx = stripCanvas.getContext('2d')!;

  // Classic warm white photo-paper background
  ctx.fillStyle = '#FAF9F6';
  ctx.fillRect(0, 0, stripW, stripH);

  for (let i = 0; i < 4; i++) {
    onFrameCount?.(i + 1);
    const y = pad + i * (frameH + 20);
    if (video && video.readyState >= 2) {
      ctx.drawImage(video, pad, y, frameW, frameH);
    } else {
      ctx.fillStyle = i % 2 === 0 ? '#1C1C1E' : '#2C2C2E';
      ctx.fillRect(pad, y, frameW, frameH);
    }
    if (i < 3) {
      await new Promise((r) => setTimeout(r, 380));
    }
  }

  // Editorial bottom stamp
  ctx.fillStyle = '#1C1C1E';
  ctx.font = 'bold 26px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(footerTitle.toUpperCase(), stripW / 2, stripH - 64);

  ctx.fillStyle = '#8E8E93';
  ctx.font = '500 18px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
  ctx.fillText(new Date().toISOString().slice(0, 10), stripW / 2, stripH - 32);

  const blob = await new Promise<Blob>((r) =>
    stripCanvas.toBlob((b) => r(b || new Blob([], { type: 'image/jpeg' })), 'image/jpeg', 0.9)
  );
  const thumbDataUrl = stripCanvas.toDataURL('image/jpeg', 0.5);
  return { blob, thumbDataUrl };
}
