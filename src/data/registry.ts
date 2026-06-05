import type { Questionnaire } from '@/types/questionnaire';

// To add a new scale: create a default-export data file under questionnaires/; no changes needed here.
const modules = import.meta.glob<{ default: Questionnaire }>('./questionnaires/*.ts', {
  eager: true,
});

// Fixed display order for the scale library / home list, layered by breadth of use:
//   1. Most mainstream general screeners: core mood scales with widest coverage in general/hospital/psychiatric settings
//   2. Common general scales: frequently used in academia, research, and community surveys (stress/sleep/well-being)
//   3. Specific symptoms / problem populations: somatic/trauma/alcohol/ADHD/worry/paranoia etc.
//   4. Specific age / life-stage populations: applicable only to perinatal, older adults, or children; narrowest audience, placed last
// Scales not listed here (e.g. newly added but not yet ordered) fall to the end, sorted alphabetically by id as a stable tiebreak.
// Register the order for any new scale here, or it will silently drop to the end (registry.test.ts will flag this).
export const DISPLAY_ORDER: readonly string[] = [
  // 1. Most mainstream general screeners
  'phq-9',
  'gad-7',

  // 2. Common general scales
  'dass-21',
  'k10',
  'ces-d',
  'pss-10',
  'who-5',

  // 3. Specific symptoms / problem populations
  'mdq',
  'phq-15',
  'pcl-5',
  'audit',
  'pswq',
  'r-gpts',
  'core-10',

  // 4. Specific age / life-stage populations
  'gds-15',
  'scared',
];

function rank(id: string): number {
  const i = DISPLAY_ORDER.indexOf(id);
  return i === -1 ? DISPLAY_ORDER.length : i;
}

export const questionnaires: Questionnaire[] = Object.values(modules)
  .map((m) => m.default)
  .sort((a, b) => rank(a.id) - rank(b.id) || a.id.localeCompare(b.id));

export function getQuestionnaire(id: string): Questionnaire | undefined {
  return questionnaires.find((q) => q.id === id);
}
