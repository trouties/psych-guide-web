import type { LocalizedString } from '@/types/i18n';
import type { Item, Questionnaire } from '@/types/questionnaire';

// 5-point Likert (0–4); positive items (q2, q3) are reverse-recoded via item.reverse.
const OPTIONS: { label: LocalizedString; value: number }[] = [
  { label: { 'zh-CN': '完全没有', en: 'Not at all' }, value: 0 },
  { label: { 'zh-CN': '偶尔有', en: 'Only occasionally' }, value: 1 },
  { label: { 'zh-CN': '有时有', en: 'Sometimes' }, value: 2 },
  { label: { 'zh-CN': '经常有', en: 'Often' }, value: 3 },
  { label: { 'zh-CN': '大部分或全部时间都有', en: 'Most or all of the time' }, value: 4 },
];

const ITEM_TEXT: Record<string, LocalizedString> = {
  q1: { 'zh-CN': '我感到紧张、焦虑或不安', en: 'I have felt tense, anxious or nervous' },
  q2: {
    'zh-CN': '我感到在需要时有人可以倾诉或寻求支持',
    en: 'I have felt I have someone to turn to for support when needed',
  },
  q3: {
    'zh-CN': '我感到自己在遇到困难时能够应对',
    en: 'I have felt able to cope when things go wrong',
  },
  q4: { 'zh-CN': '与人交谈对我来说感觉太吃力了', en: 'Talking to people has felt too much for me' },
  q5: { 'zh-CN': '我感到恐慌或极度恐惧', en: 'I have felt panic or terror' },
  q6: { 'zh-CN': '我曾想好了如何了结自己的生命', en: 'I made plans to end my life' },
  q7: {
    'zh-CN': '我难以入睡或无法持续睡眠',
    en: 'I have had difficulty getting to sleep or staying asleep',
  },
  q8: { 'zh-CN': '我感到绝望或毫无希望', en: 'I have felt despairing or hopeless' },
  q9: { 'zh-CN': '我感到不快乐', en: 'I have felt unhappy' },
  q10: {
    'zh-CN': '不受控制的画面或记忆不断困扰着我',
    en: 'Unwanted images or memories have been distressing me',
  },
};

// Positive items that require reverse scoring: q2 (someone to turn to) and q3 (able to cope).
const REVERSE = new Set(['q2', 'q3']);

const items: Item[] = Object.entries(ITEM_TEXT).map(([id, text]) => ({
  id,
  text,
  options: OPTIONS,
  ...(REVERSE.has(id) ? { reverse: true } : {}),
}));

const core10: Questionnaire = {
  id: 'core-10',
  name: {
    'zh-CN': '临床常规评估结果量表-10',
    en: 'Clinical Outcomes in Routine Evaluation 10',
  },
  abbr: 'CORE-10',
  version: '1.0',
  categories: ['distress'],
  description: {
    'zh-CN':
      '10 个条目的心理困扰评估量表，涵盖焦虑、抑郁、创伤、躯体问题、社会功能及风险，评估过去一周的状态。',
    en: '10-item measure of psychological distress covering anxiety, depression, trauma, physical problems, functioning, and risk over the past week.',
  },
  instructions: {
    'zh-CN': '在过去一周内……',
    en: 'Over the last week...',
  },
  timeWindow: 'oneWeek',
  citation:
    'Barkham, M., et al. (2001). Service profiling and outcomes benchmarking using the CORE-OM. Journal of Consulting and Clinical Psychology, 69(2), 184–196. PMID: 11393596',
  license:
    'CC BY-ND 4.0 (CORE instruments, free to reproduce; CORE System Trust, https://www.coresystemtrust.org.uk/)',
  availableLocales: ['zh-CN', 'en'],
  localeSources: {
    en: {
      kind: 'public-domain',
      source:
        'Barkham et al. (2001), CORE-10, licensed CC BY-ND 4.0 (CORE System Trust); free to reproduce.',
    },
    'zh-CN': {
      kind: 'site-translation',
      source: '译文对照公开权威版本，由本站自行翻译、校对，如有不妥欢迎指正。',
    },
  },
  items,
  scoring: {
    subscales: [],
    total: { itemIds: Object.keys(ITEM_TEXT) },
  },
  interpretation: {
    // Standard clinical bands from CORE System Trust (total 0–40, clinical cut-off ~11); no norms in the OSD, so established bands are used.
    total: [
      band(
        0,
        5,
        'healthy',
        { 'zh-CN': '健康', en: 'Healthy' },
        { 'zh-CN': '心理困扰处于健康范围。', en: 'Distress in the healthy range.' },
      ),
      band(
        6,
        10,
        'low',
        { 'zh-CN': '低度', en: 'Low' },
        { 'zh-CN': '低度心理困扰。', en: 'Low level of distress.' },
      ),
      band(
        11,
        14,
        'mild',
        { 'zh-CN': '轻度', en: 'Mild' },
        { 'zh-CN': '轻度心理困扰。', en: 'Mild level of distress.' },
      ),
      band(
        15,
        19,
        'moderate',
        { 'zh-CN': '中度', en: 'Moderate' },
        {
          'zh-CN': '中度心理困扰，建议寻求专业评估。',
          en: 'Moderate distress; professional evaluation suggested.',
        },
      ),
      band(
        20,
        24,
        'moderate-severe',
        { 'zh-CN': '中重度', en: 'Moderate-to-Severe' },
        {
          'zh-CN': '中重度心理困扰，建议尽快寻求专业帮助。',
          en: 'Moderate-to-severe distress; prompt professional help suggested.',
        },
      ),
      band(
        25,
        40,
        'severe',
        { 'zh-CN': '重度', en: 'Severe' },
        {
          'zh-CN': '重度心理困扰，强烈建议尽快就医。',
          en: 'Severe distress; strongly consider seeking care promptly.',
        },
      ),
    ],
  },
  note: {
    'zh-CN':
      '10 个条目评估近一周的总体心理痛苦，涵盖焦虑、抑郁、创伤、躯体与社会功能；含一道关于结束生命想法的条目。',
    en: "10-item measure of overall psychological distress over the past week, covering anxiety, depression, trauma, somatic, and social functioning. Includes one item about thoughts of ending one's life.",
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

export default core10;
