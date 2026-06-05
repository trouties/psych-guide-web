import type { LucideIcon } from 'lucide-react';

/**
 * Thin wrapper around Lucide icons: standardizes 1.9px stroke, no fill, wrapped in a `.icon` span
 * (for kit.css size hooks). Usage: `<Icon icon={Search} />`.
 */
export default function Icon({
  icon: Glyph,
  size = 18,
  strokeWidth = 1.9,
}: {
  icon: LucideIcon;
  size?: number;
  strokeWidth?: number;
}) {
  return (
    <span className="icon" aria-hidden="true">
      <Glyph size={size} strokeWidth={strokeWidth} />
    </span>
  );
}
