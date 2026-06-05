import {
  Activity,
  ChevronRight,
  Circle,
  CloudDrizzle,
  CloudLightning,
  Eye,
  Focus,
  Gauge,
  LayoutGrid,
  type LucideIcon,
  Moon,
  Waves,
  Wind,
  Wine,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Icon from '@/components/Icon';
import { isDirectScale } from '@/data/guide';
import type { GuideNode } from '@/data/guide/types';
import { localize } from '@/i18n/localize';
import { useLocale } from '@/i18n/useLocale';

// Explicit mapping (tree-shakeable) — avoids dynamically importing all of lucide by string key.
const GUIDE_ICONS: Record<string, LucideIcon> = {
  'cloud-drizzle': CloudDrizzle,
  wind: Wind,
  waves: Waves,
  gauge: Gauge,
  moon: Moon,
  focus: Focus,
  activity: Activity,
  'cloud-lightning': CloudLightning,
  wine: Wine,
  eye: Eye,
  'layout-grid': LayoutGrid,
};

/** Pre-assessment guide levels 1 / 2: domain navigation rows. */
export default function GuideDomainList({ nodes }: { nodes: GuideNode[] }) {
  const locale = useLocale();
  return (
    <div className="guide-list">
      {nodes.map((node) => {
        const direct = isDirectScale(node);
        const to = direct ? `/q/${direct.id}` : `/guide/${node.id}`;
        const Glyph = GUIDE_ICONS[node.icon] ?? Circle;
        return (
          <Link key={node.id} className="guide-row" to={to}>
            <span className="guide-row-ic">
              <Icon icon={Glyph} size={20} />
            </span>
            <span className="guide-row-tx">
              <span className="guide-row-t">{localize(node.label, locale)}</span>
              <span className="guide-row-d">{localize(node.blurb, locale)}</span>
            </span>
            <span className="guide-row-go">
              <Icon icon={ChevronRight} size={20} />
            </span>
          </Link>
        );
      })}
    </div>
  );
}
