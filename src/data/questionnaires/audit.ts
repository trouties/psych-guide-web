import type { LocalizedString } from '@/types/i18n';
import type { Band, Item, Questionnaire } from '@/types/questionnaire';

// Options corrected against the WHO AUDIT manual (Babor et al. 2001): the OpenScales OSD mistakenly
// applied the frequency options for item 1 to items 2–8.
// Items 9/10 use 0/2/4 scoring; zones follow the WHO manual's four zones (0–7/8–15/16–19/20–40). Skip logic is not implemented (all items answered).

/** audit1: drinking frequency (0–4) */
const OPT_FREQUENCY: { label: LocalizedString; value: number }[] = [
  { label: { 'zh-CN': '从不', en: 'Never' }, value: 0 },
  { label: { 'zh-CN': '每月一次或更少', en: 'Monthly or less' }, value: 1 },
  { label: { 'zh-CN': '每月 2–4 次', en: '2 to 4 times a month' }, value: 2 },
  { label: { 'zh-CN': '每周 2–3 次', en: '2 to 3 times a week' }, value: 3 },
  { label: { 'zh-CN': '每周 4 次或更多', en: '4 or more times a week' }, value: 4 },
];

/** audit2: drinks per occasion (0–4) */
const OPT_QUANTITY: { label: LocalizedString; value: number }[] = [
  { label: { 'zh-CN': '1–2 杯', en: '1 or 2' }, value: 0 },
  { label: { 'zh-CN': '3–4 杯', en: '3 or 4' }, value: 1 },
  { label: { 'zh-CN': '5–6 杯', en: '5 or 6' }, value: 2 },
  { label: { 'zh-CN': '7–9 杯', en: '7 to 9' }, value: 3 },
  { label: { 'zh-CN': '10 杯或更多', en: '10 or more' }, value: 4 },
];

/** audit3–audit8: occurrence frequency (0–4) */
const OPT_OCCURRENCE: { label: LocalizedString; value: number }[] = [
  { label: { 'zh-CN': '从不', en: 'Never' }, value: 0 },
  { label: { 'zh-CN': '不足每月一次', en: 'Less than monthly' }, value: 1 },
  { label: { 'zh-CN': '每月一次', en: 'Monthly' }, value: 2 },
  { label: { 'zh-CN': '每周一次', en: 'Weekly' }, value: 3 },
  { label: { 'zh-CN': '每天或几乎每天', en: 'Daily or almost daily' }, value: 4 },
];

/** audit9–audit10: yes/no group (0/2/4) */
const OPT_YESNO: { label: LocalizedString; value: number }[] = [
  { label: { 'zh-CN': '没有', en: 'No' }, value: 0 },
  { label: { 'zh-CN': '有，但不在过去一年内', en: 'Yes, but not in the last year' }, value: 2 },
  { label: { 'zh-CN': '有，在过去一年内', en: 'Yes, during the last year' }, value: 4 },
];

const items: Item[] = [
  {
    id: 'audit1',
    text: {
      'zh-CN': '你多久饮用一次含酒精的饮品？',
      en: 'How often do you have a drink containing alcohol?',
    },
    options: OPT_FREQUENCY,
  },
  {
    id: 'audit2',
    text: {
      'zh-CN':
        '在你饮酒的典型日子里，通常会喝多少标准杯（一标准杯约含 10 克纯酒精，相当于 350 mL 普通啤酒、150 mL 葡萄酒或约 45 mL 50 度白酒）？',
      en: 'How many standard drinks containing alcohol do you have on a typical day when you are drinking?',
    },
    options: OPT_QUANTITY,
  },
  {
    id: 'audit3',
    text: {
      'zh-CN': '你多久会在一次饮酒中喝 6 杯或 6 杯以上（标准杯）？',
      en: 'How often do you have 6 or more drinks on one occasion?',
    },
    options: OPT_OCCURRENCE,
  },
  {
    id: 'audit4',
    text: {
      'zh-CN': '在过去一年里，你多久会出现一旦开始饮酒就无法停下来的情况？',
      en: 'How often during the last year have you found that you were not able to stop drinking once you had started?',
    },
    options: OPT_OCCURRENCE,
  },
  {
    id: 'audit5',
    text: {
      'zh-CN': '在过去一年里，你多久会因为饮酒而没有完成通常应尽的责任或义务？',
      en: 'How often during the last year have you failed to do what was normally expected of you because of drinking?',
    },
    options: OPT_OCCURRENCE,
  },
  {
    id: 'audit6',
    text: {
      'zh-CN': '在过去一年里，你多久会在大量饮酒后的次日清晨需要先喝一杯才能让自己恢复正常状态？',
      en: 'How often during the last year have you needed a first drink in the morning to get yourself going after a heavy drinking session?',
    },
    options: OPT_OCCURRENCE,
  },
  {
    id: 'audit7',
    text: {
      'zh-CN': '在过去一年里，你多久会在饮酒后感到愧疚或自责？',
      en: 'How often during the last year have you had a feeling of guilt or remorse after drinking?',
    },
    options: OPT_OCCURRENCE,
  },
  {
    id: 'audit8',
    text: {
      'zh-CN': '在过去一年里，你多久会因为饮酒而无法记起前一晚发生的事情？',
      en: 'How often during the last year have you been unable to remember what happened the night before because of your drinking?',
    },
    options: OPT_OCCURRENCE,
  },
  {
    id: 'audit9',
    text: {
      'zh-CN': '你自己或其他人曾因为你的饮酒而受到伤害吗？',
      en: 'Have you or someone else been injured as a result of your drinking?',
    },
    options: OPT_YESNO,
  },
  {
    id: 'audit10',
    text: {
      'zh-CN': '你的家属、朋友、医生或其他健康专业人员曾对你的饮酒表示担忧，或建议你减少饮酒吗？',
      en: 'Has a relative, friend, doctor, or other health professional expressed concern about your drinking or suggested you cut down?',
    },
    options: OPT_YESNO,
  },
];

function band(
  min: number,
  max: number,
  severity: string,
  label: LocalizedString,
  description: LocalizedString,
): Band {
  return { min, max, severity, label, description };
}

const audit: Questionnaire = {
  id: 'audit',
  name: { 'zh-CN': '酒精使用障碍识别测试', en: 'Alcohol Use Disorders Identification Test' },
  abbr: 'AUDIT',
  version: '1.0',
  categories: ['substance-use'],
  description: {
    'zh-CN': 'WHO 开发的 10 题酒精使用筛查量表，评估过去一年的危险与有害饮酒模式。',
    en: '10-item WHO screening tool for hazardous and harmful alcohol use over the past year.',
  },
  instructions: {
    'zh-CN': '请回答以下关于你在过去一年里饮酒情况的问题。',
    en: 'Please answer the following questions about your alcohol use during the past year.',
  },
  timeWindow: 'oneYear',
  citation:
    'Saunders, J. B., Aasland, O. G., Babor, T. F., de la Fuente, J. R., & Grant, M. (1993). Development of the Alcohol Use Disorders Identification Test (AUDIT). Addiction, 88(6), 791–804. https://doi.org/10.1111/j.1360-0443.1993.tb02093.x',
  license: '公有领域（WHO，禁商用）—— WHO 手册声明可自由查阅、摘录、复制、翻译，不得用于商业用途',
  availableLocales: ['zh-CN', 'en'],
  localeSources: {
    en: {
      kind: 'public-domain',
      source:
        'WHO AUDIT（Babor et al. 2001 手册）；条目正文转录自 OpenScales，选项按 WHO 手册修正。',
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
      itemIds: [
        'audit1',
        'audit2',
        'audit3',
        'audit4',
        'audit5',
        'audit6',
        'audit7',
        'audit8',
        'audit9',
        'audit10',
      ],
    },
  },
  interpretation: {
    total: [
      band(
        0,
        7,
        'minimal',
        { 'zh-CN': '低风险（Ⅰ）', en: 'Low Risk (Zone I)' },
        { 'zh-CN': '饮酒风险较低。', en: 'Low-risk drinking pattern.' },
      ),
      band(
        8,
        15,
        'mild',
        { 'zh-CN': '危险性饮酒（Ⅱ）', en: 'Hazardous Use (Zone II)' },
        {
          'zh-CN': '存在危险性饮酒，建议考虑减少饮酒量。',
          en: 'Hazardous alcohol use; consider cutting down.',
        },
      ),
      band(
        16,
        19,
        'moderate',
        { 'zh-CN': '有害性饮酒（Ⅲ）', en: 'Harmful Use (Zone III)' },
        {
          'zh-CN': '存在有害性饮酒，建议接受专业辅导并持续关注。',
          en: 'Harmful alcohol use; counselling and continued monitoring suggested.',
        },
      ),
      band(
        20,
        40,
        'severe',
        { 'zh-CN': '可能存在依赖（Ⅳ）', en: 'Possible Dependence (Zone IV)' },
        {
          'zh-CN': '可能存在酒精依赖，建议寻求专科评估。',
          en: 'Possible alcohol dependence; specialist assessment suggested.',
        },
      ),
    ],
  },
  note: {
    'zh-CN': 'WHO 开发的 10 题酒精使用筛查量表，评估过去一年的危险与有害饮酒模式，适用于成人。',
    en: 'WHO-developed 10-item tool screening for hazardous and harmful alcohol use patterns over the past year, for adults.',
  },
};

export default audit;
