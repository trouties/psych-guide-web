import { useEffect, useState } from 'react';

/** Mobile breakpoint: consistent with the design spec, ≤600px is treated as mobile (detail panel switches from a popover to a bottom sheet). */
const MOBILE_QUERY = '(max-width: 600px)';

/** Reactively tracks whether the viewport is at mobile width, updating on window resize. */
export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(MOBILE_QUERY).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    const onChange = () => setIsMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return isMobile;
}
