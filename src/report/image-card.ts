import { domToBlob } from 'modern-screenshot';
import { triggerDownload } from '@/backup/download';

/**
 * Fix up the export clone to counteract three rendering artefacts caused by the browser
 * rasterising a node inside an SVG <foreignObject> (how modern-screenshot works).
 *
 * 1) Hard-width line wrapping: the library inlines each element's computed width as a fixed
 *    px value to preserve fidelity (zero slack). For single-line elements whose text nearly
 *    fills the full width (footer brand / generated-time / score label), even a sub-pixel
 *    difference or a CJK font fallback (which may produce wider glyphs) causes the fixed
 *    width to overflow → line wrap in the export (screen / PDF renders fine).
 *    - Footer brand / timestamp / score label (.bs-now) are intentionally single-line → nowrap.
 *    - The disclaimer paragraph is multi-line body text → remove the fixed width and let it
 *      reflow naturally within the available flex width (consistent with screen display).
 *
 * 2) Outline ring drift: in cues mode the selected segment (.bs-seg.is-result) draws its
 *    outline ring via box-shadow spread (0 0 0 Npx). The browser's foreignObject rasteriser
 *    mispositions spread shadows (especially on iOS WebKit) → the sharp 2 px ring shifts
 *    relative to the colour block in the export. Replace it with a real border overlay that
 *    participates in box-model layout and is not routed through the shadow pipeline. Only
 *    applies when cues=on (where the ring is already rendered); off state is left unchanged.
 *
 * 3) Gradient-bar thumb shadow drift: the "float" effect on the gradient thumb (.gs-thumb)
 *    uses a soft box-shadow and suffers the same foreignObject mispositioning as (2) — the
 *    shadow shifts right relative to the thumb in the export. The shadow is purely decorative
 *    (the thumb itself is a solid-colour bar with track peeking above/below, already legible),
 *    so it is simply removed in the export rather than rebuilt.
 *
 * Operates only on the clone; never touches the live screen DOM.
 */
export function fixupExportClone(cloned: Node): void {
  const root = cloned as HTMLElement;
  if (typeof root.querySelectorAll !== 'function') return;
  for (const el of root.querySelectorAll<HTMLElement>('.privacy-line, .gen-time, .bs-now')) {
    el.style.whiteSpace = 'nowrap';
  }
  for (const p of root.querySelectorAll<HTMLElement>('.disclaimer p')) {
    p.style.width = 'auto';
    p.style.maxWidth = 'none';
  }
  // The gradient thumb (.gs-thumb) "float" effect is a soft box-shadow; same root cause as
  // the outline ring above — foreignObject rasterisation mispositions the shadow in the export,
  // making it appear detached from the thumb. The shadow is purely decorative (the thumb is a
  // solid-colour bar with track showing at top/bottom, already legible without it), so it is
  // removed in the export: no drift, no loss of readability; the live screen DOM is unaffected.
  for (const thumb of root.querySelectorAll<HTMLElement>('.gs-thumb')) {
    thumb.style.boxShadow = 'none';
  }
  if (document.documentElement.dataset.cues === 'on') {
    for (const seg of root.querySelectorAll<HTMLElement>('.bs-seg.is-result')) {
      seg.style.boxShadow = 'none';
      // The overlay extends 4 px beyond the segment on all sides (matching the original 4 px
      // box-shadow spread ring): 2 px gap then 2 px border in --seg-on (inherited from the
      // segment). Border-radius = segment 6 px + outset 4 px = 10 px.
      const ring = root.ownerDocument.createElement('span');
      Object.assign(ring.style, {
        position: 'absolute',
        inset: '-4px',
        borderRadius: '10px',
        border: '2px solid var(--seg-on)',
        boxSizing: 'border-box',
        pointerEvents: 'none',
      });
      seg.appendChild(ring);
    }
  }
}

/**
 * Temporarily force the report paper node to "light" theme and return a restore function.
 * Intended for PDF printing: the print renderer operates on the live DOM (no off-screen clone
 * is possible), so the node is switched in beforeprint and restored in afterprint. The brief
 * visual flash is hidden behind the print dialog and is invisible to the user. Image export
 * uses the flash-free off-screen clone path (withLightClone) and does not call this function.
 *
 * Because the assist colour-scale selector is [data-cvd="assist"][data-theme="light"] (both
 * attributes must be on the same element), forcing light also mirrors the global data-cvd onto
 * this node so the colour-vision palette stays in effect in the printout. data-cues is inherited
 * from <html> and is unaffected.
 */
export function applyForcedLightPaper(node: HTMLElement): () => void {
  const prevTheme = node.dataset.theme;
  const prevCvd = node.dataset.cvd;
  node.dataset.theme = 'light';
  node.dataset.cvd = document.documentElement.dataset.cvd ?? 'standard';
  return () => {
    if (prevTheme === undefined) delete node.dataset.theme;
    else node.dataset.theme = prevTheme;
    if (prevCvd === undefined) delete node.dataset.cvd;
    else node.dataset.cvd = prevCvd;
  };
}

/**
 * Execute `capture` against an off-screen, forced-light clone of the report paper, then
 * remove the clone.
 *
 * The on-screen report follows the app theme (the paper is dark in dark mode), but exports
 * must always be a light printable sheet. modern-screenshot copies already-resolved computed
 * colours, so changing data-theme on the clone DOM after the fact will not recompute them —
 * the element being captured must itself be in light state. Switching the live node would
 * cause a visible flash; instead this function deep-clones it off-screen (the visible DOM is
 * never touched → zero flash), sets data-theme="light" + mirrors data-cvd on the clone
 * (the assist colour-scale selector requires both attributes on the same element). data-cues
 * is inherited from <html> (the clone remains a descendant of <body>) and works as normal.
 *
 * Important: the clone is a brand-new element, so its CSS entrance animations (e.g. fadeUp on
 * .bs-desc, bsFill on .bs-track, both with fill=both) replay from 0%, and modern-screenshot
 * rasterises immediately after — right at the starting frame (opacity: 0) — causing animated
 * blocks (band descriptions, etc.) to vanish from the export. To prevent this, all
 * animation and transition properties on the clone and its descendants are set to "none"
 * before capture, leaving every element at its final resting state (opacity: 1).
 *
 * @param node    The on-screen report paper element (.report-paper).
 * @param capture Capture logic to run against the off-screen clone; receives the clone and
 *                its layout bounding box.
 */
async function withLightClone<T>(
  node: HTMLElement,
  capture: (clone: HTMLElement, rect: DOMRect) => Promise<T>,
): Promise<T> {
  const width = node.getBoundingClientRect().width;
  const clone = node.cloneNode(true) as HTMLElement;
  clone.dataset.theme = 'light';
  clone.dataset.cvd = document.documentElement.dataset.cvd ?? 'standard';
  // Off-screen but still laid out normally (display:none / visibility:hidden would produce
  // empty output): fixed width matches the on-screen element to preserve line-break positions;
  // positioned far left of the viewport.
  Object.assign(clone.style, {
    position: 'fixed',
    left: '-99999px',
    top: '0',
    width: `${width}px`,
    margin: '0',
  });
  // Freeze all animations/transitions at their final state so entrance animations do not
  // replay on the fresh clone and get captured at their starting frame (see JSDoc above).
  clone.style.animation = 'none';
  clone.style.transition = 'none';
  for (const el of clone.querySelectorAll<HTMLElement>('*')) {
    el.style.animation = 'none';
    el.style.transition = 'none';
  }
  document.body.appendChild(clone);
  try {
    if (typeof document.fonts?.ready?.then === 'function') await document.fonts.ready;
    return await capture(clone, clone.getBoundingClientRect());
  } finally {
    clone.remove();
  }
}

/**
 * Rasterise the report paper DOM (.report-paper) to a PNG Blob without triggering any
 * export action.
 *
 * The source is the on-screen preview itself (single source of truth), so image = preview = PDF
 * are inherently consistent — there is no separate canvas redraw to maintain (the old approach
 * hard-coded heights, font stacks, and colour lookups, meaning any style change on the preview
 * side would silently drift away from the export).
 *
 * Entirely same-origin, zero network (local-first / privacy-first): modern-screenshot
 * serialises the node into an SVG <foreignObject> and rasterises it; self-hosted fonts are
 * inlined as data URLs via same-origin requests (satisfying CSP: font-src 'self' /
 * img-src 'self' data: / style-src 'unsafe-inline'). The export is always a light-theme sheet,
 * flash-free, and includes all animated sections. See withLightClone for details.
 *
 * Intentionally decoupled from the "export action": iOS navigator.share requires a transient
 * user activation and cannot be called after awaiting rasterisation (doing so throws
 * NotAllowedError → falls back to download, perceived as "share didn't work"). ReportPage
 * therefore calls this function to pre-generate and cache the Blob when the page is entered
 * or content changes, so the "Save as image" click can share zero-wait inside the gesture
 * (shareImageFile).
 *
 * @param node The root node of the report paper to capture (.report-paper).
 */
export async function renderReportImageBlob(node: HTMLElement): Promise<Blob> {
  return await withLightClone(node, renderReportBlob);
}

/**
 * Returns true if the current environment should use the system share sheet (rather than a
 * direct download). Only true when "coarse pointer touch device + browser supports file sharing".
 *
 * Desktop Chrome / Edge also implement canShare({files}), so checking canShare alone would
 * show the share sheet on desktop and break the established "save to file" experience. Adding
 * the pointer:coarse guard ensures desktop always downloads and mobile/tablet always shares.
 * A placeholder PNG File is used for the probe so the caller does not need to hold a real Blob
 * before deciding which path to take.
 *
 * Note: the pointer:coarse check here tests the capability "can the device invoke the system
 * share sheet to save to photos", which is semantically different from the useIsMobile
 * max-width:600 layout breakpoint (which decides between overlay vs drawer UI). They are
 * intentionally kept separate and should not be merged.
 */
export function canShareImageFiles(): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.canShare !== 'function') return false;
  if (typeof matchMedia !== 'function' || !matchMedia('(pointer: coarse)').matches) return false;
  try {
    return navigator.canShare({ files: [new File([], 'x.png', { type: 'image/png' })] });
  } catch {
    return false;
  }
}

/**
 * Invoke the system share sheet from within a user gesture (the iOS sheet includes
 * "Save Image" → saved directly to the camera roll).
 *
 * Critical: the caller must call this function synchronously inside an onClick handler using
 * an already pre-generated Blob. This function only awaits navigator.share and performs no
 * additional async work, preserving the transient user activation on iOS. A user dismissal
 * (AbortError) is treated as a normal completion; any other error is rethrown for the caller
 * to handle (e.g. fall back to download).
 */
export async function shareImageFile(blob: Blob, filename: string): Promise<void> {
  const file = new File([blob], filename, { type: 'image/png' });
  try {
    await navigator.share({ files: [file] });
  } catch (err) {
    if (isAbortError(err)) return;
    throw err;
  }
}

/** DOMException is not always a subclass of Error in all environments; detect cancellation by name. */
function isAbortError(err: unknown): boolean {
  return (
    typeof err === 'object' && err !== null && (err as { name?: unknown }).name === 'AbortError'
  );
}

/** Trigger a browser download of the pre-generated report image Blob. Shares the triggerDownload helper with JSON export. */
export function downloadImageFile(blob: Blob, filename: string): void {
  triggerDownload(blob, filename);
}

/**
 * Hard area limit for a single canvas on iOS Safari (roughly 4096² px). modern-screenshot
 * rasterises the clone into one canvas of this size; if scale × report physical pixel area
 * exceeds this value, iOS silently produces a blank or failed image.
 */
const MAX_CANVAS_AREA = 16_777_216;

/**
 * Choose the supersampling scale: pick the highest scale whose canvas physical area stays
 * within the iOS canvas limit, stepping down 3× → 2× → 1×. This prevents very long reports
 * (many dimensions + norms + disclaimer) from silently producing a blank image on mobile.
 * 3× gives the sharpest text and gradient edges; if that scale would exceed the limit, step
 * down until within bounds. For an extremely long report that exceeds the limit even at 1×,
 * output at 1× anyway (blurry but not blank); a true failure is caught by ReportPage's
 * imageError state. When rect is zero (test / no-layout environment) the area is 0, which
 * falls into the 3× bucket.
 */
function chooseScale(rect: DOMRect): number {
  for (const s of [3, 2, 1]) {
    if (rect.width * s * (rect.height * s) <= MAX_CANVAS_AREA) return s;
  }
  return 1;
}

/** Rasterise the off-screen light clone to a PNG Blob. Line-wrap fixes: see fixupExportClone; scale selection: see chooseScale. */
async function renderReportBlob(clone: HTMLElement, rect: DOMRect): Promise<Blob> {
  // The report paper has rounded corners; fill the canvas with the computed background colour
  // so the corner cutouts are not transparent — the result reads as a complete sheet of paper.
  const bg = getComputedStyle(clone).backgroundColor || '#ffffff';
  return await domToBlob(clone, {
    scale: chooseScale(rect), // prefer 3×, step down if over iOS limit: keeps text/edges sharp at high DPR and zoom
    width: rect.width,
    height: rect.height,
    backgroundColor: bg,
    type: 'image/png',
    // Lock the clone root to its border-box size so the canvas dimensions match the on-screen report paper.
    style: {
      boxSizing: 'border-box',
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      margin: '0',
    },
    onCloneNode: fixupExportClone,
  });
}
