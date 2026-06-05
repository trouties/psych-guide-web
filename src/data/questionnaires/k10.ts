import type { LocalizedString } from '@/types/i18n';
import type { Item, Questionnaire } from '@/types/questionnaire';

// 5-point Likert, values 1–5 (standard scoring: None=1 … All of the time=5); no reverse items, no multiplier.
// Note: the Hong Kong "Shall We Talk" website displays options in reverse order (1. All of the time … 5. None),
//       which is a display choice, not a scoring change. This app always assigns values 1→5 ascending.
//       Simplified Chinese option anchors follow the Zhou et al. (2008) validated version.
const OPTIONS: { label: LocalizedString; value: number }[] = [
  { label: { 'zh-CN': '几乎没有', en: 'None of the time' }, value: 1 },
  { label: { 'zh-CN': '偶尔', en: 'A little of the time' }, value: 2 },
  { label: { 'zh-CN': '有些时候', en: 'Some of the time' }, value: 3 },
  { label: { 'zh-CN': '大部分时间', en: 'Most of the time' }, value: 4 },
  { label: { 'zh-CN': '所有时间', en: 'All of the time' }, value: 5 },
];

// zh-CN = verbatim from Zhou et al. (2008) validated version; en = standard authoritative version (TAC / Andrews & Slade).
const ITEM_TEXT: Record<string, LocalizedString> = {
  k10_1: { 'zh-CN': '无缘无故地感觉到劳累？', en: 'Tired out for no good reason?' },
  k10_2: { 'zh-CN': '感到紧张？', en: 'Nervous?' },
  k10_3: {
    'zh-CN': '紧张得没有什么事情可以使您平静下来？',
    en: 'So nervous that nothing could calm you down?',
  },
  k10_4: { 'zh-CN': '感到无助（无望）？', en: 'Hopeless?' },
  k10_5: { 'zh-CN': '感到休息不好且不安？', en: 'Restless or fidgety?' },
  k10_6: { 'zh-CN': '坐立不安？', en: 'So restless you could not sit still?' },
  k10_7: { 'zh-CN': '感到沮丧？', en: 'Depressed?' },
  k10_8: {
    'zh-CN': '感到任何事情都很困难（费劲）？',
    en: 'That everything was an effort?',
  },
  k10_9: {
    'zh-CN': '感到任何事情都不能激起您的兴趣（愉快）？',
    en: 'So sad that nothing could cheer you up?',
  },
  k10_10: { 'zh-CN': '感到没有什么价值？', en: 'Worthless?' },
};

const items: Item[] = Object.entries(ITEM_TEXT).map(([id, text]) => ({
  id,
  text,
  options: OPTIONS,
}));

const k10: Questionnaire = {
  id: 'k10',
  name: {
    'zh-CN': '凯斯勒心理困扰量表',
    en: 'Kessler Psychological Distress Scale',
  },
  abbr: 'K10',
  version: '1.0',
  categories: ['distress'],
  description: {
    'zh-CN':
      '10 个条目评估过去四周的非特异性心理困扰（焦虑与抑郁相关症状的出现频率），用于一般人群的快速筛查。',
    en: '10-item measure of non-specific psychological distress over the past four weeks, based on the frequency of anxiety- and depression-related symptoms; higher scores indicate greater distress.',
  },
  instructions: {
    'zh-CN': '请根据您在过去四周中的感受和体会，针对以下每一项，选择最符合您情况的选项。',
    en: 'These questions ask how you have been feeling over the past 30 days. For each item, choose the option that best represents how often you have felt that way.',
  },
  // Assessment window: Zhou et al. validated version uses 'past 4 weeks'; the English authoritative version uses 'past 30 days' — consistent.
  timeWindow: 'fourWeeks',
  citation:
    'Kessler, R. C., Andrews, G., Colpe, L. J., Hiripi, E., Mroczek, D. K., Normand, S.-L. T., Walters, E. E., & Zaslavsky, A. M. (2002). Short screening scales to monitor population prevalences and trends in non-specific psychological distress. Psychological Medicine, 32(6), 959–976.',
  license:
    '自由使用（须署名，非商业）—— © WHO 2003；Kessler / WHO 持版权，允许无限制免费使用，须保留版权声明并引用',
  availableLocales: ['zh-CN', 'en'],
  localeSources: {
    en: {
      kind: 'public-domain',
      source: `Kessler et al. (2002) K10, standard authoritative English version (TAC / Comorbidity Guidelines). 
        WHO 2003, free to use.`,
    },
    'zh-CN': {
      kind: 'authoritative',
      source:
        '周成超, 楚洁, 王婷, 等 (2008). 简易心理状况评定量表 Kessler10 中文版的信度和效度评价. 中国临床心理学杂志, 16(6), 627–629. ',
    },
  },
  items,
  scoring: {
    subscales: [],
    total: { itemIds: Object.keys(ITEM_TEXT) },
  },
  // Andrews & Slade (2001) four-band scheme, covering 10–50 continuously; the most widely used interpretation standard.
  // The "Shall We Talk" page's interpretation table (which erroneously labels both the 20–24 and 25–29 bands as "likely to be well") is not referenced.
  interpretation: {
    total: [
      band(
        10,
        15,
        'low',
        { 'zh-CN': '低', en: 'Low' },
        {
          'zh-CN': '心理困扰处于低水平，大多数人群落在此范围。',
          en: 'Low level of psychological distress, where most people score.',
        },
      ),
      band(
        16,
        21,
        'moderate',
        { 'zh-CN': '中', en: 'Moderate' },
        {
          'zh-CN': '中度心理困扰，可留意自身的情绪状态。',
          en: 'Moderate psychological distress; it may help to keep an eye on how you are feeling.',
        },
      ),
      band(
        22,
        29,
        'high',
        { 'zh-CN': '高', en: 'High' },
        {
          'zh-CN': '较高的心理困扰，建议关注，并考虑寻求专业评估。',
          en: 'High psychological distress; attention is suggested, and a professional assessment may help.',
        },
      ),
      band(
        30,
        50,
        'very-high',
        { 'zh-CN': '极高', en: 'Very high' },
        {
          'zh-CN': '极高的心理困扰，建议尽早寻求专业帮助。',
          en: 'Very high psychological distress; consider seeking professional help promptly.',
        },
      ),
    ],
  },
  note: {
    'zh-CN':
      '10 个条目评估近四周的非特异性心理困扰，混合低阈值与高阈值条目，对一般与临床人群均有良好区分力，无反向计分题；总分 10–50，按 Andrews & Slade (2001) 分为低 / 中 / 高 / 极高四段。本量表为筛查工具，非诊断工具。',
    en: '10-item measure of non-specific psychological distress over the past four weeks, mixing low- and high-threshold items for good discrimination in both general and clinical populations; no reverse-scored items. Total 10–50, banded Low / Moderate / High / Very high per Andrews & Slade (2001). A screening tool, not a diagnostic instrument.',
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

export default k10;
