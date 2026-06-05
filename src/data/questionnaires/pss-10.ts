import type { LocalizedString } from '@/types/i18n';
import type { Item, Questionnaire } from '@/types/questionnaire';

const OPTIONS: { label: LocalizedString; value: number }[] = [
  { label: { 'zh-CN': '从不', en: 'Never' }, value: 0 },
  { label: { 'zh-CN': '几乎不', en: 'Almost Never' }, value: 1 },
  { label: { 'zh-CN': '有时', en: 'Sometimes' }, value: 2 },
  { label: { 'zh-CN': '相当经常', en: 'Fairly Often' }, value: 3 },
  { label: { 'zh-CN': '非常频繁', en: 'Very Often' }, value: 4 },
];

const ITEM_TEXT: Record<string, LocalizedString> = {
  pss1: {
    'zh-CN': '在过去一个月里，你有多经常因为发生了意想不到的事情而感到心烦意乱？',
    en: 'In the last month, how often have you been upset because of something that happened unexpectedly?',
  },
  pss2: {
    'zh-CN': '在过去一个月里，你有多经常感到自己无法掌控生活中重要的事情？',
    en: 'In the last month, how often have you felt that you were unable to control the important things in your life?',
  },
  pss3: {
    'zh-CN': '在过去一个月里，你有多经常感到紧张、感觉「压力很大」？',
    en: 'In the last month, how often have you felt nervous and "stressed"?',
  },
  pss4: {
    'zh-CN': '在过去一个月里，你有多经常对自己处理个人问题的能力感到有把握？',
    en: 'In the last month, how often have you felt confident about your ability to handle your personal problems?',
  },
  pss5: {
    'zh-CN': '在过去一个月里，你有多经常感到事情在朝着你希望的方向发展？',
    en: 'In the last month, how often have you felt that things were going your way?',
  },
  pss6: {
    'zh-CN': '在过去一个月里，你有多经常发现自己应付不了所有必须完成的事情？',
    en: 'In the last month, how often have you found that you could not cope with all the things that you had to do?',
  },
  pss7: {
    'zh-CN': '在过去一个月里，你有多经常能够控制自己内心的烦躁感？',
    en: 'In the last month, how often have you been able to control irritations in your life?',
  },
  pss8: {
    'zh-CN': '在过去一个月里，你有多经常感到自己游刃有余，能把事情处理好？',
    en: 'In the last month, how often have you felt that you were on top of things?',
  },
  pss9: {
    'zh-CN': '在过去一个月里，你有多经常因为自己无法掌控的事情而感到生气？',
    en: 'In the last month, how often have you been angered because of things that were outside of your control?',
  },
  pss10: {
    'zh-CN': '在过去一个月里，你有多经常感到困难越积越多、多到你无法克服？',
    en: 'In the last month, how often have you felt difficulties were piling up so high that you could not overcome them?',
  },
};

// Reverse-scored items: pss4, pss5, pss7, pss8.
const REVERSE_IDS = new Set(['pss4', 'pss5', 'pss7', 'pss8']);

const items: Item[] = Object.entries(ITEM_TEXT).map(([id, text]) => ({
  id,
  text,
  options: OPTIONS,
  ...(REVERSE_IDS.has(id) ? { reverse: true } : {}),
}));

const pss10: Questionnaire = {
  id: 'pss-10',
  name: { 'zh-CN': '知觉压力量表-10', en: 'Perceived Stress Scale-10' },
  abbr: 'PSS-10',
  version: '1.0',
  categories: ['stress'],
  description: {
    'zh-CN': '10 道题的知觉压力量表，评估过去一个月对生活压力的主观感受。',
    en: "10-item scale measuring the degree to which situations in one's life over the last month are appraised as stressful.",
  },
  instructions: {
    'zh-CN': '以下问题询问你在过去一个月里的感受与想法。请针对每道题，选出你有该感受或想法的频率。',
    en: 'The questions in this scale ask you about your feelings and thoughts during the last month. In each case, please indicate how often you felt or thought a certain way.',
  },
  timeWindow: 'oneMonth',
  citation:
    'Cohen, S., Kamarck, T., & Mermelstein, R. (1983). A global measure of perceived stress. Journal of Health and Social Behavior, 24(4), 385–396.',
  license:
    '自由使用（非营利/研究）—— © Sheldon Cohen，非营利研究与教育用途无需许可；商用需另行许可',
  availableLocales: ['zh-CN', 'en'],
  localeSources: {
    en: {
      kind: 'public-domain',
      source:
        'Cohen et al. (1983), PSS-10；条目正文转录自 PhenX Toolkit PX180801（OpenScales OSD）。',
    },
    'zh-CN': {
      kind: 'site-translation',
      source: '译文对照公开权威版本，由本站自行翻译、校对，如有不妥欢迎指正。',
    },
  },
  items,
  scoring: {
    subscales: [],
    total: {
      itemIds: ['pss1', 'pss2', 'pss3', 'pss4', 'pss5', 'pss6', 'pss7', 'pss8', 'pss9', 'pss10'],
    },
  },
  interpretation: {
    total: [
      band(
        0,
        13,
        'minimal',
        { 'zh-CN': '压力水平较低', en: 'Low Perceived Stress' },
        {
          'zh-CN': '你当前感知到的压力水平较低。以上为常用参考范围，并非临床诊断标准。',
          en: 'Your perceived stress level is low. This is a commonly used reference range, not a clinical cutoff.',
        },
      ),
      band(
        14,
        26,
        'moderate',
        { 'zh-CN': '压力水平中等', en: 'Moderate Perceived Stress' },
        {
          'zh-CN':
            '你当前感知到的压力水平中等，建议关注压力管理策略。以上为常用参考范围，并非临床诊断标准。',
          en: 'Your perceived stress level is moderate; consider stress-management strategies. This is a commonly used reference range, not a clinical cutoff.',
        },
      ),
      band(
        27,
        40,
        'severe',
        { 'zh-CN': '压力水平较高', en: 'High Perceived Stress' },
        {
          'zh-CN':
            '你当前感知到的压力水平较高，建议寻求支持或咨询专业人士。以上为常用参考范围，并非临床诊断标准。',
          en: 'Your perceived stress level is high; consider seeking support or professional advice. This is a commonly used reference range, not a clinical cutoff.',
        },
      ),
    ],
  },
  note: {
    'zh-CN':
      '10 个条目评估近一个月对生活压力的主观感受，适用于 12 岁以上，含反向计分题；另有 14 题与 4 题版本。',
    en: '10-item scale assessing subjective perceived stress over the past month, suitable for ages 12 and above. Includes reverse-scored items; 14-item and 4-item versions also exist.',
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

export default pss10;
