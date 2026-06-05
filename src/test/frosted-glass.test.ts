import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Frosted-glass (backdrop-filter) layering guard:
 *
 * An element with backdrop-filter becomes the backdrop root for its descendants —
 * descendant overlays can only sample within that element, not the page content,
 * so their frosted effect silently breaks.
 * The top bar (.header) contains an info popover (.ipop, e.g. the accessibility menu), therefore:
 *
 *  1. The top bar frosted effect must live on .header::before (a pseudo-element has no descendants
 *     and does not isolate any overlays);
 *  2. The .header element itself must never have backdrop-filter (otherwise the accessibility
 *     popover's frosted effect breaks);
 *  3. Overlays (.ipop) and drawers (.sheet) must use the same frosted recipe as the top bar
 *     (translucent background color-mix + backdrop-filter).
 */

// Vitest runs from the project root, so cwd is the repository root.
const root = (p: string) => resolve(process.cwd(), p);

interface CssRule {
  selector: string;
  body: string;
}

/** Extracts leaf rules (selector + declaration body) from CSS; strips comments first to prevent comment text from merging with selectors. */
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

/** Finds rules by exact selector match (any selector in a comma-separated group that exactly equals the given selector counts as a hit). */
function rulesOf(rules: CssRule[], selector: string): CssRule[] {
  return rules.filter((r) => r.selector.split(',').some((s) => s.trim() === selector));
}

const FROSTED = /backdrop-filter:/;
// Note: color-mix() contains nested parentheses from var(); cannot use [^)]* to cut off.
const TRANSLUCENT_BG = /background:\s*color-mix\(.*transparent\s*\)/;

describe('frosted-glass layering (top bar vs info popover inside top bar)', () => {
  const kit = readFileSync(root('src/styles/kit.css'), 'utf8');
  const modules = readFileSync(root('src/styles/new-modules.css'), 'utf8');
  const kitRules = leafRules(kit);
  const moduleRules = leafRules(modules);

  it('sticky-stack ancestor elements (.topbar-stack / .header) must not have backdrop-filter (would become backdrop root, isolating the frosted effect of popovers inside the top bar)', () => {
    for (const selector of ['.topbar-stack', '.header']) {
      for (const rule of rulesOf(kitRules, selector)) {
        expect(
          FROSTED.test(rule.body),
          `${selector} rule block contains backdrop-filter:\n${rule.body}`,
        ).toBe(false);
      }
    }
  });

  it('top bar frosted effect is carried by .topbar-stack::before alone (translucent background + backdrop-filter)', () => {
    const before = rulesOf(kitRules, '.topbar-stack::before');
    expect(before.length, '.topbar-stack::before rule is missing').toBeGreaterThan(0);
    const body = before.map((r) => r.body).join('\n');
    expect(FROSTED.test(body), '.topbar-stack::before is missing backdrop-filter').toBe(true);
    expect(
      TRANSLUCENT_BG.test(body),
      '.topbar-stack::before is missing translucent background (color-mix … transparent)',
    ).toBe(true);
  });

  it('info popover (.ipop) and mobile drawer (.sheet) use the same frosted recipe as the top bar', () => {
    for (const selector of ['.ipop', '.sheet']) {
      const body = rulesOf(moduleRules, selector)
        .map((r) => r.body)
        .join('\n');
      expect(FROSTED.test(body), `${selector} is missing backdrop-filter`).toBe(true);
      expect(TRANSLUCENT_BG.test(body), `${selector} is missing translucent background`).toBe(true);
    }
  });
});
