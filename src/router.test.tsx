import type { RouteObject } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import ReportPage from '@/pages/ReportPage';
import { routes } from '@/router';

// Find a route in the route tree by path (only one level of children, sufficient here).
function findByPath(list: RouteObject[], path: string): RouteObject | undefined {
  for (const route of list) {
    if (route.path === path) return route;
    const hit = route.children && findByPath(route.children, path);
    if (hit) return hit;
  }
  return undefined;
}

describe('route code splitting', () => {
  it('report route is lazy and resolves to the ReportPage default export on demand', async () => {
    const report = findByPath(routes, 'q/:id/report');
    expect(report).toBeDefined();
    // No longer a static element (which would be bundled into the initial chunk).
    expect(report?.element).toBeUndefined();
    expect(typeof report?.lazy).toBe('function');

    // v7 lazy is a union of "function | object" forms; only the function form is used here; assert then call.
    type LazyComponent = () => Promise<{ Component: unknown }>;
    const mod = await (report?.lazy as LazyComponent | undefined)?.();
    expect(mod?.Component).toBe(ReportPage);
  });

  it('other pages remain static elements and have not been accidentally split (regression guard)', () => {
    for (const path of ['q/:id', 'q/:id/answer', 'q/:id/result', 'history', 'data']) {
      const route = findByPath(routes, path);
      expect(route?.element, `${path} should be a static element`).toBeDefined();
      expect(route?.lazy, `${path} should not be lazy`).toBeUndefined();
    }
  });
});
