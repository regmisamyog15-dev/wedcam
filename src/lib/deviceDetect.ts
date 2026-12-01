/**
 * Returns true only for handheld mobile phones and tablets (iOS, iPadOS, Android, etc.).
 * Returns false for Mac, Windows, and Linux laptops/desktops so they cannot open the wedding camera.
 */
export function isHandheldDevice(
  ua: string = typeof navigator !== 'undefined' ? navigator.userAgent : '',
  platform: string = typeof navigator !== 'undefined' ? navigator.platform || '' : '',
  maxTouchPoints: number = typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0
): boolean {
  if (/iPhone|iPad|iPod/i.test(ua)) return true;
  if (platform === 'MacIntel' && maxTouchPoints > 1) return true;
  if (/Android/i.test(ua)) return true;
  if (/Mobile|Tablet|Silk|Kindle|PlayBook|BB10|IEMobile|Opera Mini/i.test(ua)) return true;
  return false;
}
