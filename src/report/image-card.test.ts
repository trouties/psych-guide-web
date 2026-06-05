import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyForcedLightPaper,
  canShareImageFiles,
  downloadImageFile,
  fixupExportClone,
  renderReportImageBlob,
  shareImageFile,
} from '@/report/image-card';

// Real rasterisation (SVG foreignObject → canvas) requires a browser engine that happy-dom
// cannot provide; mock modern-screenshot and only verify clone setup and output options.
vi.mock('modern-screenshot', () => ({
  domToBlob: vi.fn(async () => new Blob(['png'], { type: 'image/png' })),
}));

// happy-dom does not implement URL.createObjectURL / revokeObjectURL; stub them so the download path can run.
if (!URL.createObjectURL) URL.createObjectURL = vi.fn(() => 'blob:mock');
if (!URL.revokeObjectURL) URL.revokeObjectURL = vi.fn();

const originalCreate = document.createElement.bind(document);

describe('renderReportImageBlob', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('rasterises off-screen clone → returns PNG Blob (output options include type=image/png)', async () => {
    const { domToBlob } = await import('modern-screenshot');
    const blob = await renderReportImageBlob(originalCreate('div') as HTMLDivElement);
    expect(blob).toBeInstanceOf(Blob);
    expect(domToBlob).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ type: 'image/png' }),
    );
  });

  it('captures an off-screen light-theme clone (theme=light + mirrored cvd); live node is never mutated (zero flash)', async () => {
    const { domToBlob } = await import('modern-screenshot');
    // Screen is dark + assist cvd: export clone should be forced to light and mirror cvd=assist, while the live node stays dark.
    document.documentElement.dataset.theme = 'dark';
    document.documentElement.dataset.cvd = 'assist';
    const node = originalCreate('div') as HTMLDivElement;
    node.dataset.theme = 'dark';
    let capturedIsClone = false;
    let themeAtCapture: string | undefined;
    let cvdAtCapture: string | undefined;
    vi.mocked(domToBlob).mockImplementationOnce(async (n) => {
      const el = n as unknown as HTMLElement;
      capturedIsClone = el !== node; // captured the clone, not the original node → no mutation → zero flash
      themeAtCapture = el.dataset.theme;
      cvdAtCapture = el.dataset.cvd;
      return new Blob(['png'], { type: 'image/png' });
    });

    await renderReportImageBlob(node);

    expect(capturedIsClone).toBe(true);
    expect(themeAtCapture).toBe('light');
    expect(cvdAtCapture).toBe('assist');
    // Live node display state was never mutated, and the off-screen clone has been removed from the DOM
    expect(node.dataset.theme).toBe('dark');
    expect(document.querySelector('body > [style*="-99999"]')).toBeNull();
    delete document.documentElement.dataset.theme;
    delete document.documentElement.dataset.cvd;
  });

  it('freezes animation/transition on clone before capture (prevents entrance animation replaying at starting frame)', async () => {
    const { domToBlob } = await import('modern-screenshot');
    const node = originalCreate('div') as HTMLDivElement;
    const child = originalCreate('div') as HTMLDivElement; // simulates .bs-desc (has fadeUp entrance animation)
    child.className = 'bs-desc';
    node.appendChild(child);
    let cloneRootAnim: string | undefined;
    let cloneChildAnim: string | undefined;
    let cloneChildTrans: string | undefined;
    vi.mocked(domToBlob).mockImplementationOnce(async (n) => {
      const root = n as unknown as HTMLElement;
      cloneRootAnim = root.style.animation;
      const c = root.querySelector<HTMLElement>('.bs-desc');
      cloneChildAnim = c?.style.animation;
      cloneChildTrans = c?.style.transition;
      return new Blob(['png'], { type: 'image/png' });
    });

    await renderReportImageBlob(node);

    expect(cloneRootAnim).toBe('none');
    expect(cloneChildAnim).toBe('none');
    expect(cloneChildTrans).toBe('none');
  });

  // domToBlob type signature is resolved as a single-argument callback, so options are not
  // read inside the mock implementation; retrieve them from mock.calls at index [1] instead.
  function lastScale(mockFn: { mock: { calls: unknown[][] } }): number | undefined {
    const opts = mockFn.mock.calls.at(-1)?.[1] as { scale?: number } | undefined;
    return opts?.scale;
  }

  it('standard size uses 3× supersampling (sharpness)', async () => {
    const { domToBlob } = await import('modern-screenshot');

    await renderReportImageBlob(originalCreate('div') as HTMLDivElement);

    expect(lastScale(vi.mocked(domToBlob))).toBe(3);
  });

  function mockRect(width: number, height: number): void {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      width,
      height,
      top: 0,
      left: 0,
      right: width,
      bottom: height,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect);
  }

  it('long report: 3× exceeds iOS canvas area limit but 2× fits → falls back to 2×', async () => {
    const { domToBlob } = await import('modern-screenshot');
    // 390×6000: 3× = 1170×18000 ≈ 21.1M px² exceeds 16,777,216; 2× = 780×12000 ≈ 9.4M fits.
    mockRect(390, 6000);

    await renderReportImageBlob(originalCreate('div') as HTMLDivElement);

    expect(lastScale(vi.mocked(domToBlob))).toBe(2);
  });

  it('extremely long report: 2× still exceeds limit → steps all the way down to 1× (output best-effort, not blank)', async () => {
    const { domToBlob } = await import('modern-screenshot');
    // 1600×4000: 3× = 57.6M, 2× = 25.6M both exceed 16,777,216; 1× = 6.4M fits → uses 1×.
    mockRect(1600, 4000);

    await renderReportImageBlob(originalCreate('div') as HTMLDivElement);

    expect(lastScale(vi.mocked(domToBlob))).toBe(1);
  });
});

describe('downloadImageFile', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('pre-generated Blob triggers a.click download via object URL → URL is revoked afterwards (no network)', () => {
    const click = vi.fn();
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL');
    vi.spyOn(document, 'createElement').mockImplementation(((tag: string) => {
      if (tag === 'a') return { href: '', download: '', click } as unknown as HTMLElement;
      return originalCreate(tag);
    }) as typeof document.createElement);

    downloadImageFile(new Blob(['png'], { type: 'image/png' }), 'PHQ-9-2026-06-03.png');

    expect(click).toHaveBeenCalled();
    expect(revokeSpy).toHaveBeenCalled();
  });

  it('filename is forwarded to a.download', () => {
    let downloadName = '';
    vi.spyOn(document, 'createElement').mockImplementation(((tag: string) => {
      if (tag === 'a') {
        return {
          href: '',
          set download(v: string) {
            downloadName = v;
          },
          get download() {
            return downloadName;
          },
          click: vi.fn(),
        } as unknown as HTMLElement;
      }
      return originalCreate(tag);
    }) as typeof document.createElement);

    downloadImageFile(new Blob(['x']), 'DASS-21-2026-06-03.png');
    expect(downloadName).toBe('DASS-21-2026-06-03.png');
  });
});

describe('canShareImageFiles / shareImageFile — export routing', () => {
  const nav = navigator as unknown as { share?: unknown; canShare?: unknown };
  const hadShare = 'share' in nav;
  const hadCanShare = 'canShare' in nav;
  const origShare = nav.share;
  const origCanShare = nav.canShare;

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    if (hadShare) nav.share = origShare;
    else delete nav.share;
    if (hadCanShare) nav.canShare = origCanShare;
    else delete nav.canShare;
  });

  it('canShareImageFiles: coarse-pointer touch device + file sharing supported → true', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn((q: string) => ({ matches: q.includes('coarse') })),
    );
    nav.canShare = vi.fn(() => true);
    expect(canShareImageFiles()).toBe(true);
  });

  it('canShareImageFiles: desktop (non-coarse pointer) returns false even when canShare is supported', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: false })), // pointer:coarse → false (fine pointer / desktop)
    );
    nav.canShare = vi.fn(() => true);
    expect(canShareImageFiles()).toBe(false);
  });

  it('canShareImageFiles: no canShare on navigator → false', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: true })),
    );
    delete nav.canShare;
    expect(canShareImageFiles()).toBe(false);
  });

  it('shareImageFile: constructs a PNG File from the filename and calls navigator.share', async () => {
    const shareFn = vi.fn(async () => {});
    nav.share = shareFn;
    await shareImageFile(new Blob(['png'], { type: 'image/png' }), 'PHQ-9.png');
    expect(shareFn).toHaveBeenCalledWith(expect.objectContaining({ files: [expect.any(File)] }));
  });

  it('shareImageFile: user dismisses the share sheet (AbortError) → resolves normally without throwing', async () => {
    nav.share = vi.fn(async () => {
      throw Object.assign(new Error('cancel'), { name: 'AbortError' });
    });
    await expect(shareImageFile(new Blob(['x']), 'x.png')).resolves.toBeUndefined();
  });

  it('shareImageFile: non-abort error → rethrows for the caller to fall back to download', async () => {
    nav.share = vi.fn(async () => {
      throw Object.assign(new Error('no'), { name: 'NotAllowedError' });
    });
    await expect(shareImageFile(new Blob(['x']), 'x.png')).rejects.toThrow();
  });
});

describe('fixupExportClone — counteract foreignObject rasterisation artefacts', () => {
  afterEach(() => {
    delete document.documentElement.dataset.cues;
  });

  function makeSeg(): { root: HTMLElement; seg: HTMLElement } {
    const root = originalCreate('div') as HTMLElement;
    const seg = originalCreate('button') as HTMLElement;
    seg.className = 'bs-seg is-result';
    // Simulate the outline ring box-shadow as inlined by modern-screenshot (resolved to concrete colours).
    seg.style.boxShadow = '0 0 0 2px rgb(255, 255, 255), 0 0 0 4px rgb(0, 0, 0)';
    root.appendChild(seg);
    return { root, seg };
  }

  it('cues=on: selected segment box-shadow outline ring replaced with a real border overlay (prevents iOS export ring drift)', () => {
    document.documentElement.dataset.cues = 'on';
    const { root, seg } = makeSeg();

    fixupExportClone(root);

    // The drifting spread-shadow ring is cleared; a border overlay that participates in box-model layout takes its place (no drift).
    expect(seg.style.boxShadow).toBe('none');
    const ring = seg.querySelector('span');
    expect(ring).not.toBeNull();
    expect(ring?.style.border).toContain('2px');
    expect(ring?.style.position).toBe('absolute');
  });

  it('cues=off: accessibility outline not rendered, export is unchanged (no overlay added, box-shadow untouched)', () => {
    const { root, seg } = makeSeg();
    const before = seg.style.boxShadow;

    fixupExportClone(root);

    expect(seg.querySelector('span')).toBeNull();
    expect(seg.style.boxShadow).toBe(before);
  });

  it('single-line labels (footer brand / time / score) get nowrap (prevents wrap from fixed width + CJK font fallback)', () => {
    const root = originalCreate('div') as HTMLElement;
    const make = (cls: string) => {
      const el = originalCreate('span') as HTMLElement;
      el.className = cls;
      root.appendChild(el);
      return el;
    };
    const privacy = make('privacy-line');
    const genTime = make('gen-time');
    const score = make('bs-now'); // single-line score label

    fixupExportClone(root);

    expect(privacy.style.whiteSpace).toBe('nowrap');
    expect(genTime.style.whiteSpace).toBe('nowrap');
    expect(score.style.whiteSpace).toBe('nowrap');
  });

  it('gradient bar thumb (.gs-thumb) float shadow is removed in export (prevents foreignObject rasterisation shadow drift)', () => {
    const root = originalCreate('div') as HTMLElement;
    const thumb = originalCreate('span') as HTMLElement;
    thumb.className = 'gs-thumb';
    // Simulate the float shadow as inlined by modern-screenshot (--shadow-2 resolved to a concrete value).
    thumb.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.15)';
    root.appendChild(thumb);

    // Independent of cues: the gradient bar always has the float shadow regardless of accessibility mode; always removed in exports.
    fixupExportClone(root);

    expect(thumb.style.boxShadow).toBe('none');
  });
});

describe('applyForcedLightPaper', () => {
  beforeEach(() => {
    delete document.documentElement.dataset.cvd;
  });

  it('forces light and mirrors <html data-cvd>; restore() reinstates the original values', () => {
    document.documentElement.dataset.cvd = 'assist';
    const node = document.createElement('div');
    node.dataset.theme = 'dark';
    const restore = applyForcedLightPaper(node);
    expect(node.dataset.theme).toBe('light');
    expect(node.dataset.cvd).toBe('assist');
    restore();
    expect(node.dataset.theme).toBe('dark');
    expect(node.dataset.cvd).toBeUndefined();
  });

  it('when data-theme/data-cvd were absent, restore() removes them again', () => {
    const node = document.createElement('div');
    const restore = applyForcedLightPaper(node);
    expect(node.dataset.theme).toBe('light');
    expect(node.dataset.cvd).toBe('standard'); // no cvd on <html> → falls back to standard
    restore();
    expect(node.dataset.theme).toBeUndefined();
    expect(node.dataset.cvd).toBeUndefined();
  });
});
