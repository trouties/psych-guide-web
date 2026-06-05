import type { LocalizedString } from '@/types/i18n';
import type { Item, Questionnaire } from '@/types/questionnaire';

const YES: LocalizedString = { 'zh-CN': '是', en: 'Yes' };
const NO: LocalizedString = { 'zh-CN': '否', en: 'No' };

/**
 * GDS-15 items score in different directions: items where the depressive answer is "Yes" score yes→1,
 * while positive items (satisfied/content) score no→1.
 * Rather than using a reverse flag, each item's Yes/No option values are set explicitly (consistent with the OSD).
 */
function yesNo(depressiveAnswer: 'yes' | 'no'): { label: LocalizedString; value: number }[] {
  const yesVal = depressiveAnswer === 'yes' ? 1 : 0;
  return [
    { label: YES, value: yesVal },
    { label: NO, value: 1 - yesVal },
  ];
}

// Positive items where the depressive answer is 'No' (satisfied/good spirits/happy/wonderful to be alive/full of energy): gds1, 5, 7, 11, 13.
const POSITIVE = new Set(['gds1', 'gds5', 'gds7', 'gds11', 'gds13']);

const ITEM_TEXT: Record<string, LocalizedString> = {
  gds1: {
    'zh-CN': '您对目前的生活基本上感到满意吗？',
    en: 'Are you basically satisfied with your life?',
  },
  gds2: {
    'zh-CN': '您是否不再像以前那样参加许多活动或感兴趣的事情了？',
    en: 'Have you dropped many of your activities and interests?',
  },
  gds3: { 'zh-CN': '您是否觉得自己的生活很空虚？', en: 'Do you feel that your life is empty?' },
  gds4: { 'zh-CN': '您是否经常觉得生活没什么意思？', en: 'Do you often get bored?' },
  gds5: {
    'zh-CN': '您大多数时候心情都比较好吗？',
    en: 'Are you in good spirits most of the time?',
  },
  gds6: {
    'zh-CN': '您是否担心自己会遇到什么不好的事？',
    en: 'Are you afraid that something bad is going to happen to you?',
  },
  gds7: { 'zh-CN': '您大多数时候感到快乐吗？', en: 'Do you feel happy most of the time?' },
  gds8: { 'zh-CN': '您是否经常感到无能为力？', en: 'Do you often feel helpless?' },
  gds9: {
    'zh-CN': '您是否宁愿待在家里，也不愿意出门活动？',
    en: 'Do you prefer to stay at home, rather than going out and doing new things?',
  },
  gds10: {
    'zh-CN': '您是否觉得自己的记忆出现了不少问题？',
    en: 'Do you feel you have more problems with memory than most?',
  },
  gds11: {
    'zh-CN': '您觉得现在活着是一件美好的事吗？',
    en: 'Do you think it is wonderful to be alive now?',
  },
  gds12: {
    'zh-CN': '您是否觉得自己现在没什么价值？',
    en: 'Do you feel pretty worthless the way you are now?',
  },
  gds13: { 'zh-CN': '您是否感到精力充沛？', en: 'Do you feel full of energy?' },
  gds14: {
    'zh-CN': '您是否觉得自己的处境毫无希望？',
    en: 'Do you feel that your situation is hopeless?',
  },
  gds15: {
    'zh-CN': '您是否觉得大多数人都比您过得好？',
    en: 'Do you think that most people are better off than you are?',
  },
};

const items: Item[] = Object.entries(ITEM_TEXT).map(([id, text]) => ({
  id,
  text,
  options: yesNo(POSITIVE.has(id) ? 'no' : 'yes'),
}));

const gds15: Questionnaire = {
  id: 'gds-15',
  name: { 'zh-CN': '老年抑郁量表（简版）', en: 'Geriatric Depression Scale (Short Form)' },
  abbr: 'GDS-15',
  version: '1.0',
  categories: ['depression'],
  description: {
    'zh-CN': '老年抑郁量表简版共 15 题，采用是／否作答形式，用于筛查老年人抑郁状况。',
    en: '15-item short form of the Geriatric Depression Scale using a Yes/No format, designed to screen for depression in older adults.',
  },
  instructions: {
    'zh-CN': '请根据您过去一周的感受，选择最符合实际情况的答案。',
    en: 'Choose the best answer for how you have felt over the past week.',
  },
  timeWindow: 'oneWeek',
  citation:
    'Sheikh, J. I., & Yesavage, J. A. (1986). Geriatric Depression Scale (GDS): Recent evidence and development of a shorter version. Clinical Gerontologist, 5(1–2), 165–173. https://doi.org/10.1300/J018v05n01_09',
  license:
    'Public Domain (GDS is in the public domain; https://web.stanford.edu/~yesavage/GDS.html)',
  availableLocales: ['zh-CN', 'en'],
  localeSources: {
    en: {
      kind: 'public-domain',
      source:
        'Yesavage et al. (1982) / Sheikh & Yesavage (1986), GDS-15, public domain (Stanford GDS page).',
    },
    'zh-CN': {
      kind: 'site-translation',
      source: '本站据公开来源策展的简体中文译本，已审校（针对老年人群语言适配）。',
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
        4,
        'normal',
        { 'zh-CN': '正常', en: 'Normal' },
        { 'zh-CN': '无明显抑郁症状。', en: 'No significant depressive symptoms.' },
      ),
      band(
        5,
        8,
        'mild',
        { 'zh-CN': '轻度抑郁', en: 'Mild Depression' },
        {
          'zh-CN': '提示轻度抑郁，建议留意情绪变化。',
          en: 'Suggests mild depression; watchful waiting suggested.',
        },
      ),
      band(
        9,
        11,
        'moderate',
        { 'zh-CN': '中度抑郁', en: 'Moderate Depression' },
        {
          'zh-CN': '提示中度抑郁，建议寻求专业评估。',
          en: 'Suggests moderate depression; professional evaluation suggested.',
        },
      ),
      band(
        12,
        15,
        'severe',
        { 'zh-CN': '重度抑郁', en: 'Severe Depression' },
        {
          'zh-CN': '提示重度抑郁，建议尽快寻求专业帮助。',
          en: 'Suggests severe depression; prompt professional help suggested.',
        },
      ),
    ],
  },
  note: {
    'zh-CN': '专为老年人设计的 15 题抑郁筛查量表，以「是 / 否」作答，简便易行。',
    en: '15-item depression screening scale designed for older adults, answered with simple yes/no responses.',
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

export default gds15;
