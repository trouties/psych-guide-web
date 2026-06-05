import { useEffect, useRef, useState } from 'react';

/**
 * Observes an element's content width via ResizeObserver, updating on window/layout changes.
 * Used so SVG charts draw at real CSS pixels (1 viewBox unit = 1px) rather than scaling a fixed
 * viewBox — otherwise font sizes and stroke widths grow proportionally with the scaling.
 */
export function useElementWidth<T extends HTMLElement>(): {
  ref: React.RefObject<T | null>;
  width: number;
} {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof ResizeObserver === 'undefined') {
      // Test environment / old browsers: fall back to a one-time measurement
      setWidth(el.clientWidth);
      return;
    }
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w) setWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return { ref, width };
}
