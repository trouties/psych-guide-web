import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Grayscale monotonicity guard for the accessibility severity scale
 * ([data-cvd="assist"] override block in tokens.css):
 * the luminance of all 6 solid colors must be strictly monotonic (decreasing in light
 * mode, increasing in dark mode) with a sufficiently large step between adjacent levels —
 * this is the fundamental guarantee that the scale remains distinguishable for
 * red-green / blue-yellow / full color-vision deficiency. This test enforces that
 * property whenever color values change.
 *
 * The standard scale (current state) is known to be non-monotonic by design choice
 * and is not constrained here.
 */

// vitest runs from the project root, so cwd is the repository root.
const root = (p: string) => resolve(process.cwd(), p);

/** Minimum luminance difference between adjacent levels (ITU-R BT.601, 0–255): ensures visually distinguishable step sizes. */
const MIN_STEP = 10;

/** Grayscale luminance (ITU-R BT.601): matches what is perceived by full color-vision deficiency / grayscale displays. */
function gray(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

interface CssRule {
  selector: string;
  body: string;
}

/** Extracts leaf rules (selector + declaration body) from CSS. Strips comments first
    (comment text can bleed into selectors and interfere with selector-based filtering);
    does not handle nesting, but rules inside @media blocks are matched independently. */
function leafRules(css: string): CssRule[] {
  const noComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules: CssRule[] = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m: RegExpExecArray | null = re.exec(noComments);
  while (m !== null) {
    rules.push({ selector: (m[1] ?? '').trim(), body: m[2] ?? '' });
    m = re.exec(noComments);
  }
  return rules;
}

/** Extracts the solid colors for --sev-0…5 from a declaration body in order (excludes -soft / -on). */
function extractSolids(body: string): string[] {
  const solids: string[] = [];
  for (let i = 0; i < 6; i++) {
    const m = body.match(new RegExp(`--sev-${i}:\\s*(#[0-9a-fA-F]{6})\\s*;`));
    if (!m?.[1]) throw new Error(`Missing solid color for --sev-${i} in declaration body`);
    solids.push(m[1]);
  }
  return solids;
}

function isStrictlyDecreasing(values: number[], minStep: number): boolean {
  return values.every((v, i) => i === 0 || (values[i - 1] ?? 0) - v >= minStep);
}

function isStrictlyIncreasing(values: number[], minStep: number): boolean {
  return values.every((v, i) => i === 0 || v - (values[i - 1] ?? 0) >= minStep);
}

describe('grayscale monotonicity of the accessibility severity scale (data-cvd="assist")', () => {
  const css = readFileSync(root('src/styles/tokens.css'), 'utf8');
  const assistRules = leafRules(css).filter((r) => r.selector.includes('data-cvd="assist"'));

  const lightRule = assistRules.find(
    (r) => !r.selector.includes('dark') && !r.selector.includes(':not'),
  );
  const darkRule = assistRules.find((r) => r.selector.includes('data-theme="dark"'));
  const systemDarkRule = assistRules.find((r) => r.selector.includes(':not([data-theme])'));

  it('tokens.css contains light / dark / system-follow three assist override blocks', () => {
    expect(lightRule, 'light block missing').toBeDefined();
    expect(darkRule, 'dark block missing').toBeDefined();
    expect(
      systemDarkRule,
      'system-follow (prefers-color-scheme) fallback block missing',
    ).toBeDefined();
  });

  it(`light assist: 6 solid colors strictly monotonically decreasing in luminance (adjacent step ≥ ${MIN_STEP})`, () => {
    const grays = extractSolids(lightRule?.body ?? '').map(gray);
    expect(
      isStrictlyDecreasing(grays, MIN_STEP),
      `luminance sequence ${grays.map(Math.round).join(' → ')}`,
    ).toBe(true);
  });

  it(`dark assist: 6 solid colors strictly monotonically increasing in luminance (adjacent step ≥ ${MIN_STEP})`, () => {
    const grays = extractSolids(darkRule?.body ?? '').map(gray);
    expect(
      isStrictlyIncreasing(grays, MIN_STEP),
      `luminance sequence ${grays.map(Math.round).join(' → ')}`,
    ).toBe(true);
  });

  it('system-follow dark fallback block matches explicit dark block values (prevents accidental drift)', () => {
    expect(extractSolids(systemDarkRule?.body ?? '')).toEqual(extractSolids(darkRule?.body ?? ''));
  });
});

describe('accessibility theme color synchronization (site-wide accent / feedback colors follow assist, switching to blue-orange axis)', () => {
  const css = readFileSync(root('src/styles/tokens.css'), 'utf8');
  const assistRules = leafRules(css).filter((r) => r.selector.includes('data-cvd="assist"'));

  const lightRule = assistRules.find(
    (r) => !r.selector.includes('dark') && !r.selector.includes(':not'),
  );
  const darkRule = assistRules.find((r) => r.selector.includes('data-theme="dark"'));
  const systemDarkRule = assistRules.find((r) => r.selector.includes(':not([data-theme])'));

  /** Theme / feedback color tokens that must be overridden in sync with assist (maintains the "theme color ↔ component color" relationship). */
  const THEME_TOKENS = [
    '--accent',
    '--accent-hover',
    '--accent-press',
    '--accent-soft',
    '--accent-softer',
    '--accent-on-soft',
    '--ring',
    '--positive',
    '--positive-soft',
    '--caution',
    '--caution-soft',
    '--danger',
    '--danger-soft',
  ] as const;

  /** Extracts a token's declaration value by exact name match (avoids --accent matching --accent-hover). */
  function tokenValue(body: string, token: string): string | undefined {
    return body.match(new RegExp(`${token}:\\s*(#[0-9a-fA-F]{6})\\s*;`))?.[1]?.toLowerCase();
  }

  it.each(THEME_TOKENS)('all three assist override blocks cover %s', (token) => {
    for (const rule of [lightRule, darkRule, systemDarkRule]) {
      expect(
        tokenValue(rule?.body ?? '', token),
        `${rule?.selector} missing ${token}`,
      ).toBeDefined();
    }
  });

  it('system-follow dark fallback block matches explicit dark block theme colors (prevents accidental drift)', () => {
    for (const token of THEME_TOKENS) {
      expect(tokenValue(systemDarkRule?.body ?? '', token), token).toBe(
        tokenValue(darkRule?.body ?? '', token),
      );
    }
  });

  it("assist accent and sev-0 are both blue-family (hue relationship consistent with standard palette's teal ↔ green)", () => {
    // Blue-family criterion: B channel is the maximum of the three channels. Both light and dark accent / sev-0 must satisfy this.
    const isBlueish = (hex: string) => {
      const n = Number.parseInt(hex.slice(1), 16);
      const r = (n >> 16) & 255;
      const g = (n >> 8) & 255;
      const b = n & 255;
      return b > r && b > g;
    };
    for (const rule of [lightRule, darkRule]) {
      const accent = tokenValue(rule?.body ?? '', '--accent');
      const sev0 = tokenValue(rule?.body ?? '', '--sev-0');
      expect(accent && isBlueish(accent), `accent ${accent} should be blue-family`).toBe(true);
      expect(sev0 && isBlueish(sev0), `sev-0 ${sev0} should be blue-family`).toBe(true);
    }
  });
});
