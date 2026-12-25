/**
 * FullscreenController — Coordinates:
 * 1. Browser Fullscreen API (with graceful fallback if denied)
 * 2. UI Chrome hiding (handled by React state synced to fullscreenchange + ESC)
 * 3. Wide overview camera framing handled by Office3DView/BuildingScene3D
 */

export async function requestBrowserFullscreen(el?: HTMLElement | null): Promise<boolean> {
  const target = el || document.documentElement;
  if (!target?.requestFullscreen) return false;
  try {
    if (!document.fullscreenElement) {
      await target.requestFullscreen();
    }
    return true;
  } catch {
    return false;
  }
}

export async function exitBrowserFullscreen(): Promise<void> {
  try {
    if (document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen();
    }
  } catch {
    // ignore permission or browser-state errors
  }
}

export function onBrowserFullscreenChange(cb: (isFullscreen: boolean) => void): () => void {
  const handler = () => cb(Boolean(document.fullscreenElement));
  document.addEventListener('fullscreenchange', handler);
  return () => document.removeEventListener('fullscreenchange', handler);
}
