import type { LocalizedString } from '@/types/i18n';
import type { Band, Item, Questionnaire } from '@/types/questionnaire';

// 0–4 numeric scale (all five values selectable); no reverse items.
// The official original (Oxford official PDF / Freeman et al. 2021) provides text anchors only at the endpoints:
// 0 = Not at all, 4 = Totally; intermediate values 1/2/3 have no labels and are not fabricated (the UI renders them as numbers).
const OPTIONS: { label?: LocalizedString; value: number }[] = [
  { label: { 'zh-CN': '完全没有', en: 'Not at all' }, value: 0 },
  { value: 1 },
  { value: 2 },
  { value: 3 },
  { label: { 'zh-CN': '完全如此', en: 'Totally' }, value: 4 },
];

const ITEM_TEXT: Record<string, LocalizedString> = {
  rgpts1: {
    'zh-CN': '我花了不少时间想着朋友们在背后议论我。',
    en: 'I spent time thinking about friends gossiping about me.',
  },
  rgpts2: { 'zh-CN': '我经常听到别人在提及我。', en: 'I often heard people referring to me.' },
  rgpts3: {
    'zh-CN': '感觉朋友和同事在评头论足，让我很难受。',
    en: 'I have been upset by friends and colleagues judging me critically.',
  },
  rgpts4: {
    'zh-CN': '别人肯定在背后嘲笑过我。',
    en: 'People definitely laughed at me behind my back.',
  },
  rgpts5: {
    'zh-CN': '我一直在想别人是否在刻意回避我。',
    en: 'I have been thinking a lot about people avoiding me.',
  },
  rgpts6: {
    'zh-CN': '周围人一直在向我隐晦地传递某些信息。',
    en: 'People have been dropping hints for me.',
  },
  rgpts7: {
    'zh-CN': '我相信某些人并非表面上看起来那样。',
    en: 'I believed that certain people were not what they seemed.',
  },
  rgpts8: {
    'zh-CN': '别人在背后说我的闲话让我感到很烦恼。',
    en: 'People talking about me behind my back upset me.',
  },
  rgpts9: { 'zh-CN': '某些人对我怀有敌意。', en: 'Certain individuals have had it in for me.' },
  rgpts10: {
    'zh-CN': '有人故意盯着我看，想让我感到受威胁。',
    en: 'People wanted me to feel threatened, so they stared at me.',
  },
  rgpts11: {
    'zh-CN': '我确信有人故意做某些事来惹怒我。',
    en: 'I was certain people did things in order to annoy me.',
  },
  rgpts12: {
    'zh-CN': '我深信有人在针对我密谋策划。',
    en: 'I was convinced there was a conspiracy against me.',
  },
  rgpts13: { 'zh-CN': '我确定有人想要伤害我。', en: 'I was sure someone wanted to hurt me.' },
  rgpts14: {
    'zh-CN': '我无法停止去想有人想故意迷惑我。',
    en: "I couldn't stop thinking about people wanting to confuse me.",
  },
  rgpts15: { 'zh-CN': '被迫害的感受令我十分痛苦。', en: 'I was distressed by being persecuted.' },
  rgpts16: {
    'zh-CN': '我很难停止去想有人想让我感到难受。',
    en: 'It was difficult to stop thinking about people wanting to make me feel bad.',
  },
  rgpts17: {
    'zh-CN': '有人是故意对我表现出敌意的。',
    en: 'People have been hostile towards me on purpose.',
  },
  rgpts18: {
    'zh-CN': '想到有人想伤害我，我感到非常愤怒。',
    en: 'I was angry that someone wanted to hurt me.',
  },
};

// Two subscales: Ideas of Reference (items 1–8, 0–32) and Ideas of Persecution (items 9–18, 0–40). Like DASS, no combined total is reported.
const SUBSCALE_ITEMS = {
  reference: ['rgpts1', 'rgpts2', 'rgpts3', 'rgpts4', 'rgpts5', 'rgpts6', 'rgpts7', 'rgpts8'],
  persecution: [
    'rgpts9',
    'rgpts10',
    'rgpts11',
    'rgpts12',
    'rgpts13',
    'rgpts14',
    'rgpts15',
    'rgpts16',
    'rgpts17',
    'rgpts18',
  ],
} as const;

function subscaleOf(id: string): string {
  for (const [sub, ids] of Object.entries(SUBSCALE_ITEMS)) {
    if ((ids as readonly string[]).includes(id)) return sub;
  }
  throw new Error(`R-GPTS: item ${id} not assigned to any subscale`);
}

const items: Item[] = Object.entries(ITEM_TEXT).map(([id, text]) => ({
  id,
  text,
  options: OPTIONS,
  subscale: subscaleOf(id),
}));

function band(
  min: number,
  max: number,
  severity: string,
  label: LocalizedString,
  description: LocalizedString,
): Band {
  return { min, max, severity, label, description };
}

// Severity labels for five bands, reused across subscales (Freeman et al. 2021).
const L = {
  average: { 'zh-CN': '平均', en: 'Average' },
  elevated: { 'zh-CN': '偏高', en: 'Elevated' },
  modSevere: { 'zh-CN': '中重度', en: 'Moderately Severe' },
  severe: { 'zh-CN': '重度', en: 'Severe' },
  verySevere: { 'zh-CN': '极重度', en: 'Very Severe' },
};
const D = (zh: string, en: string): LocalizedString => ({ 'zh-CN': zh, en });

const rgpts: Questionnaire = {
  id: 'r-gpts',
  name: {
    'zh-CN': '修订版 Green 等偏执思维量表',
    en: 'Revised Green et al. Paranoid Thoughts Scale',
  },
  abbr: 'R-GPTS',
  version: '1.0',
  categories: ['paranoia'],
  description: {
    'zh-CN':
      '共 18 题，测量过去一个月的偏执思维，包含关系观念分量表（8 题）和被害观念分量表（10 题）。',
    en: '18-item measure of paranoid thinking over the past month, comprising an Ideas of Reference subscale (8 items) and an Ideas of Persecution subscale (10 items).',
  },
  // Instructions follow the Oxford official PDF: includes the 0–4 scale explanation and the reminder not to rate experiences had under the influence of drugs.
  instructions: {
    'zh-CN':
      '回想过去一个月，从 0（完全没有）到 4（完全如此）评价以下感受的程度。请不要根据您在药物影响下可能有过的体验来评分。',
    en: 'Think about the last month and indicate the extent of these feelings from 0 (Not at all) to 4 (Totally). Please do not rate items according to any experiences you may have had under the influence of drugs.',
  },
  timeWindow: 'oneMonth',
  citation:
    'Freeman, D., Loe, B. S., Kingdon, D., et al. (2021). The revised Green et al., Paranoid Thoughts Scale (R-GPTS): psychometric properties, severity ranges, and clinical cut-offs. Psychological Medicine, 51(2), 244–253. https://doi.org/10.1017/S0033291719003155',
  license: 'CC BY (Freeman et al., 2021, Psychological Medicine)',
  availableLocales: ['zh-CN', 'en'],
  localeSources: {
    en: {
      kind: 'public-domain',
      source:
        'Freeman et al. (2021), R-GPTS, licensed CC BY (Psychological Medicine). Item text verified against the official instrument PDF (Oxford, psy.ox.ac.uk).',
    },
    'zh-CN': {
      kind: 'site-translation',
      source: '译文对照公开权威版本，由本站自行翻译、校对，如有不妥欢迎指正。',
    },
  },
  items,
  scoring: {
    subscales: [
      {
        id: 'reference',
        name: { 'zh-CN': '关系观念', en: 'Ideas of Reference' },
        itemIds: [...SUBSCALE_ITEMS.reference],
      },
      {
        id: 'persecution',
        name: { 'zh-CN': '被害观念', en: 'Ideas of Persecution' },
        itemIds: [...SUBSCALE_ITEMS.persecution],
      },
    ],
    total: { itemIds: [] }, // R-GPTS clinical cut-offs are given per subscale; no combined total is reported.
  },
  interpretation: {
    // Ranges taken from the severity bands in Freeman et al. (2021).
    reference: [
      band(0, 9, 'average', L.average, D('处于一般人群的平均范围。', 'Within the average range.')),
      band(10, 15, 'elevated', L.elevated, D('略高于平均水平。', 'Slightly above average.')),
      band(
        16,
        20,
        'moderately-severe',
        L.modSevere,
        D('中重度关系观念。', 'Moderately severe ideas of reference.'),
      ),
      band(
        21,
        24,
        'severe',
        L.severe,
        D('重度关系观念，建议寻求专业评估。', 'Severe; professional evaluation suggested.'),
      ),
      band(
        25,
        32,
        'very-severe',
        L.verySevere,
        D(
          '极重度关系观念，强烈建议寻求专业帮助。',
          'Very severe; prompt professional help suggested.',
        ),
      ),
    ],
    persecution: [
      band(0, 5, 'average', L.average, D('处于一般人群的平均范围。', 'Within the average range.')),
      band(6, 10, 'elevated', L.elevated, D('略高于平均水平。', 'Slightly above average.')),
      band(
        11,
        17,
        'moderately-severe',
        L.modSevere,
        D('中重度被害观念。', 'Moderately severe ideas of persecution.'),
      ),
      band(
        18,
        27,
        'severe',
        L.severe,
        D('重度被害观念，建议寻求专业评估。', 'Severe; professional evaluation suggested.'),
      ),
      band(
        28,
        40,
        'very-severe',
        L.verySevere,
        D(
          '极重度被害观念，强烈建议寻求专业帮助。',
          'Very severe; prompt professional help suggested.',
        ),
      ),
    ],
  },
  note: {
    'zh-CN':
      '分「关系观念」（第 1–8 题）与「被害观念」（第 9–18 题）两个子量表分别计分，不报合并总分；作答为 0–4 数字刻度，仅两端有文字锚点。',
    en: 'Contains two subscales — Reference Ideas (items 1–8) and Persecution Ideas (items 9–18) — scored separately with no combined total. Items are rated 0–4 with anchors only at the endpoints.',
  },
};

export default rgpts;
