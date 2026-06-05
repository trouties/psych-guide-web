import type { LocalizedString } from '@/types/i18n';
import type { Item, Questionnaire } from '@/types/questionnaire';

const OPTIONS: { label: LocalizedString; value: number }[] = [
  { label: { 'zh-CN': '完全没有', en: 'At no time' }, value: 0 },
  { label: { 'zh-CN': '偶尔', en: 'Some of the time' }, value: 1 },
  { label: { 'zh-CN': '不到一半时间', en: 'Less than half of the time' }, value: 2 },
  { label: { 'zh-CN': '超过一半时间', en: 'More than half of the time' }, value: 3 },
  { label: { 'zh-CN': '大部分时间', en: 'Most of the time' }, value: 4 },
  { label: { 'zh-CN': '全部时间', en: 'All of the time' }, value: 5 },
];

const ITEM_TEXT: Record<string, LocalizedString> = {
  who1: {
    'zh-CN': '我感到愉快、精神振奋。',
    en: 'I have felt cheerful and in good spirits.',
  },
  who2: {
    'zh-CN': '我感到平静、放松。',
    en: 'I have felt calm and relaxed.',
  },
  who3: {
    'zh-CN': '我感到积极主动、精力充沛。',
    en: 'I have felt active and vigorous.',
  },
  who4: {
    'zh-CN': '我醒来时感到神清气爽、休息充分。',
    en: 'I woke up feeling fresh and rested.',
  },
  who5: {
    'zh-CN': '我的日常生活充满了让我感兴趣的事情。',
    en: 'My daily life has been filled with things that interest me.',
  },
};

const items: Item[] = Object.entries(ITEM_TEXT).map(([id, text]) => ({
  id,
  text,
  options: OPTIONS,
}));

const who5: Questionnaire = {
  id: 'who-5',
  name: { 'zh-CN': 'WHO-5 幸福感指数', en: 'WHO-5 Well-Being Index' },
  abbr: 'WHO-5',
  version: '1.0',
  categories: ['wellbeing'],
  description: {
    'zh-CN': '5 道题的主观幸福感自评量表，评估过去两周的感受状态；分数越高代表幸福感越好。',
    en: '5-item positively worded measure of subjective well-being over the past two weeks.',
  },
  instructions: {
    'zh-CN': '请针对以下五项陈述，选出最符合你在过去两周里实际感受的选项。',
    en: 'Please indicate for each of the five statements which is closest to how you have been feeling over the last two weeks.',
  },
  timeWindow: 'twoWeeks',
  citation:
    'Topp, C. W., Østergaard, S. D., Søndergaard, S., & Bech, P. (2015). The WHO-5 Well-Being Index: A systematic review of the literature. Psychotherapy and Psychosomatics, 84(3), 167–176. https://doi.org/10.1159/000376585',
  license: 'CC BY-NC-SA 3.0 IGO —— WHO 持有；非商业可自由使用、翻译，须署名',
  availableLocales: ['zh-CN', 'en'],
  localeSources: {
    en: {
      kind: 'public-domain',
      source: 'WHO-5 Well-Being Index（WHO），CC BY-NC-SA 3.0 IGO；条目正文转录自 OpenScales。',
    },
    'zh-CN': {
      kind: 'authoritative',
      source:
        'WHO-5 Well-Being Index，WHO 官方授权简体中文版（2016年版本）。题目及选项措辞与 WHO 官方中文验证版对齐。',
    },
  },
  items,
  polarity: 'higher-is-better',
  scoring: {
    subscales: [],
    total: {
      itemIds: ['who1', 'who2', 'who3', 'who4', 'who5'],
      multiplier: 4,
    },
  },
  interpretation: {
    total: [
      band(
        0,
        50,
        'low',
        { 'zh-CN': '幸福感偏低', en: 'Low Well-Being' },
        {
          'zh-CN':
            '分数越高代表幸福感越好。你的得分提示主观幸福感偏低，建议进一步关注自身情绪状态。',
          en: 'Higher scores mean better well-being. A score of 50 or below suggests low well-being; further assessment for low mood may be worthwhile.',
        },
      ),
      band(
        51,
        100,
        'good',
        { 'zh-CN': '幸福感良好', en: 'Good Well-Being' },
        {
          'zh-CN': '分数越高代表幸福感越好。你的得分提示目前主观幸福感状态良好。',
          en: 'Higher scores mean better well-being. Your score suggests good well-being.',
        },
      ),
    ],
  },
  note: {
    'zh-CN':
      '5 个条目评估过去两周内的主观幸福感，正向量表（分越高代表幸福感越好）；原始分 0–25，×4 换算为百分制 0–100，≤50 提示低幸福感，适用于成人及青少年。',
    en: '5-item positive scale assessing subjective well-being over the past 2 weeks (higher score = better well-being); raw score 0–25, multiplied by 4 to give a 0–100 percentage score; ≤50 suggests low well-being. Suitable for adults and adolescents.',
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

export default who5;
