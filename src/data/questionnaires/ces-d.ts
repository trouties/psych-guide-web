import type { LocalizedString } from '@/types/i18n';
import type { Item, Questionnaire } from '@/types/questionnaire';

// 4-point Likert (0–3); reverse items are recoded via item.reverse (score.ts: effective = max+min - value).
const OPTIONS: { label: LocalizedString; value: number }[] = [
  {
    label: {
      'zh-CN': '偶尔或没有（少于 1 天）',
      en: 'Rarely or none of the time (less than 1 day)',
    },
    value: 0,
  },
  {
    label: { 'zh-CN': '有时有（1—2 天）', en: 'Some or a little of the time (1-2 days)' },
    value: 1,
  },
  {
    label: {
      'zh-CN': '时常有（3—4 天）',
      en: 'Occasionally or a moderate amount of time (3-4 days)',
    },
    value: 2,
  },
  {
    label: { 'zh-CN': '大部分时间都有（5—7 天）', en: 'Most or all of the time (5-7 days)' },
    value: 3,
  },
];

const ITEM_TEXT: Record<string, LocalizedString> = {
  cesd1: {
    'zh-CN': '我因一些小事而烦恼。',
    en: "I was bothered by things that usually don't bother me.",
  },
  cesd2: {
    'zh-CN': '我不想吃东西，胃口很差。',
    en: 'I did not feel like eating; my appetite was poor.',
  },
  cesd3: {
    'zh-CN': '即使有家人或朋友的帮助，我也无法排解心中的苦闷。',
    en: 'I felt that I could not shake off the blues even with help from my family or friends.',
  },
  cesd4: {
    'zh-CN': '我觉得我和别人一样好。',
    en: 'I felt that I was just as good as other people.',
  },
  cesd5: {
    'zh-CN': '我集中精力做事有困难。',
    en: 'I had trouble keeping my mind on what I was doing.',
  },
  cesd6: { 'zh-CN': '我感到情绪低落、抑郁。', en: 'I felt depressed.' },
  cesd7: {
    'zh-CN': '我觉得做任何事情都要费很大的力气。',
    en: 'I felt that everything I did was an effort.',
  },
  cesd8: { 'zh-CN': '我觉得我的前途是有希望的。', en: 'I felt hopeful about the future.' },
  cesd9: {
    'zh-CN': '我觉得我这一生没有什么值得回忆的事。',
    en: 'I thought my life had been a failure.',
  },
  cesd10: { 'zh-CN': '我感到恐惧、害怕。', en: 'I felt fearful.' },
  cesd11: { 'zh-CN': '我睡眠不好。', en: 'My sleep was restless.' },
  cesd12: { 'zh-CN': '我感到快乐。', en: 'I was happy.' },
  cesd13: { 'zh-CN': '我说话比平日少。', en: 'I talked less than usual.' },
  cesd14: { 'zh-CN': '我感到孤独。', en: 'I felt lonely.' },
  cesd15: { 'zh-CN': '周围的人对我不友善。', en: 'People were unfriendly.' },
  cesd16: { 'zh-CN': '我享受生活。', en: 'I enjoyed life.' },
  cesd17: { 'zh-CN': '我曾经哭泣过。', en: 'I had crying spells.' },
  cesd18: { 'zh-CN': '我感到悲伤。', en: 'I felt sad.' },
  cesd19: { 'zh-CN': '我觉得人们不喜欢我。', en: 'I felt that people disliked me.' },
  cesd20: { 'zh-CN': '我觉得无法继续我的日常工作。', en: 'I could not get "going."' },
};

// Positive affect items (reverse-scored): cesd4, cesd8, cesd12, cesd16.
const REVERSE = new Set(['cesd4', 'cesd8', 'cesd12', 'cesd16']);

const items: Item[] = Object.entries(ITEM_TEXT).map(([id, text]) => ({
  id,
  text,
  options: OPTIONS,
  ...(REVERSE.has(id) ? { reverse: true } : {}),
}));

const cesd: Questionnaire = {
  id: 'ces-d',
  name: {
    'zh-CN': '流调中心抑郁量表',
    en: 'Center for Epidemiologic Studies Depression Scale',
  },
  abbr: 'CES-D',
  version: '1.0',
  categories: ['depression'],
  description: {
    'zh-CN': '共 20 题的自评抑郁量表，评估过去一周内的抑郁症状。',
    en: '20-item self-report depression scale measuring depressive symptoms over the past week.',
  },
  instructions: {
    'zh-CN':
      '以下列出了一些您可能有过的感受或行为。请告诉我，在过去一周内，您有多频繁地出现以下情况。',
    en: 'Below is a list of the ways you might have felt or behaved. Please tell me how often you have felt this way during the past week.',
  },
  timeWindow: 'oneWeek',
  citation:
    'Radloff, L. S. (1977). The CES-D scale: A self-report depression scale for research in the general population. Applied Psychological Measurement, 1(3), 385–401. https://doi.org/10.1177/014662167700100306',
  license: 'Public Domain (CES-D is in the public domain; see https://cesd-r.com/)',
  availableLocales: ['zh-CN', 'en'],
  localeSources: {
    en: {
      kind: 'public-domain',
      source: 'Radloff (1977), CES-D, public domain (https://cesd-r.com/).',
    },
    'zh-CN': {
      kind: 'authoritative',
      source:
        '王征宇（1984）. 抑郁自评量表（CES-D）中文版. 上海精神医学. 本站题目正文据此标准中文版修订，部分措辞参照临床通用版本校正。',
    },
  },
  items,
  scoring: {
    subscales: [],
    total: { itemIds: Object.keys(ITEM_TEXT) },
  },
  interpretation: {
    total: [
      band(
        0,
        15,
        'below-threshold',
        { 'zh-CN': '低于临床阈值', en: 'Below Clinical Threshold' },
        {
          'zh-CN': '抑郁症状低于临床显著水平。',
          en: 'Depressive symptoms below the clinically significant threshold.',
        },
      ),
      band(
        16,
        60,
        'significant',
        { 'zh-CN': '抑郁症状达临床显著水平', en: 'Clinically Significant Depressive Symptoms' },
        {
          'zh-CN': '抑郁症状达到临床显著水平，建议寻求专业评估。',
          en: 'Clinically significant depressive symptoms; professional evaluation suggested.',
        },
      ),
    ],
  },
  note: {
    'zh-CN':
      '20 个条目筛查近一周抑郁症状，总分 0–60，≥16 提示临床显著；其中 4 道正性情感陈述采用反向计分。',
    en: '20-item scale screening depressive symptoms over the past week; total 0–60, with ≥16 indicating clinically significant depression. Four positively worded items are reverse-scored.',
  },
};

/** Local helper to shorten Band literals. */
function band(
  min: number,
  max: number,
  severity: string,
  label: LocalizedString,
  description: LocalizedString,
) {
  return { min, max, severity, label, description };
}

export default cesd;
