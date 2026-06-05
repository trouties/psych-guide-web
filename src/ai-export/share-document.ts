import { triggerDownload } from '@/backup/download';

export type ShareOutcome = 'shared' | 'downloaded' | 'cancelled';

/** Whether the browser can share a file via Web Share (primarily mobile; usually false on desktop). */
export function canShareFile(): boolean {
  try {
    if (typeof navigator === 'undefined' || !navigator.canShare) return false;
    const probe = new File(['x'], 'probe.md', { type: 'text/plain' });
    return navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

/**
 * Prefers Web Share for the .md file; falls back to download on unsupported/error;
 * returns 'cancelled' if the user cancels.
 * Uses text/plain MIME to maximize mobile share-target compatibility (extension stays .md).
 */
export async function shareOrDownloadDocument(
  text: string,
  filename: string,
  title: string,
): Promise<ShareOutcome> {
  if (canShareFile()) {
    const file = new File([text], filename, { type: 'text/plain' });
    try {
      await navigator.share({ files: [file], title });
      return 'shared';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return 'cancelled';
      // Other errors → fall through to download fallback.
    }
  }
  triggerDownload(new Blob([text], { type: 'text/plain' }), filename);
  return 'downloaded';
}
