import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/backup/download', () => ({ triggerDownload: vi.fn() }));

import { shareOrDownloadDocument } from '@/ai-export/share-document';
import { triggerDownload } from '@/backup/download';

const orig = globalThis.navigator;
afterEach(() => {
  vi.clearAllMocks();
  Object.defineProperty(globalThis, 'navigator', { value: orig, configurable: true });
});
function setNavigator(nav: Partial<Navigator>) {
  Object.defineProperty(globalThis, 'navigator', { value: nav, configurable: true });
}

describe('shareOrDownloadDocument', () => {
  it('share supported → calls navigator.share, returns shared, no download', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    setNavigator({ canShare: () => true, share } as unknown as Navigator);
    expect(await shareOrDownloadDocument('hi', 'a.md', 'T')).toBe('shared');
    expect(share).toHaveBeenCalledTimes(1);
    expect(triggerDownload).not.toHaveBeenCalled();
  });

  it('user cancels (AbortError) → cancelled, no download', async () => {
    const err = new Error('x');
    err.name = 'AbortError';
    setNavigator({
      canShare: () => true,
      share: vi.fn().mockRejectedValue(err),
    } as unknown as Navigator);
    expect(await shareOrDownloadDocument('hi', 'a.md', 'T')).toBe('cancelled');
    expect(triggerDownload).not.toHaveBeenCalled();
  });

  it('share not supported → download fallback, returns downloaded', async () => {
    setNavigator({} as unknown as Navigator);
    expect(await shareOrDownloadDocument('hi', 'a.md', 'T')).toBe('downloaded');
    expect(triggerDownload).toHaveBeenCalledTimes(1);
  });

  it('share throws non-cancel error → download fallback', async () => {
    setNavigator({
      canShare: () => true,
      share: vi.fn().mockRejectedValue(new Error('boom')),
    } as unknown as Navigator);
    expect(await shareOrDownloadDocument('hi', 'a.md', 'T')).toBe('downloaded');
    expect(triggerDownload).toHaveBeenCalledTimes(1);
  });
});
