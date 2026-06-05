import type { LocalizedString } from '@/types/i18n';
import type { Item, Questionnaire } from '@/types/questionnaire';

const OPTIONS: { label: LocalizedString; value: number }[] = [
  { label: { 'zh-CN': '完全不会', en: 'Not at all' }, value: 0 },
  { label: { 'zh-CN': '有几天', en: 'Several days' }, value: 1 },
  { label: { 'zh-CN': '一半以上的天数', en: 'More than half the days' }, value: 2 },
  { label: { 'zh-CN': '几乎每天', en: 'Nearly every day' }, value: 3 },
];

const ITEM_TEXT: Record<string, LocalizedString> = {
  gad1: { 'zh-CN': '感到紧张、焦虑或忐忑不安', en: 'Feeling nervous, anxious or on edge' },
  gad2: { 'zh-CN': '无法停止或控制担忧', en: 'Not being able to stop or control worrying' },
  gad3: { 'zh-CN': '对各种事情担忧过多', en: 'Worrying too much about different things' },
  gad4: { 'zh-CN': '难以放松下来', en: 'Trouble relaxing' },
  gad5: { 'zh-CN': '烦躁不安，难以静下来', en: 'Being so restless that it is hard to sit still' },
  gad6: { 'zh-CN': '变得容易烦恼或易怒', en: 'Becoming easily annoyed or irritable' },
  gad7: {
    'zh-CN': '感到害怕，好像有可怕的事情会发生',
    en: 'Feeling afraid as if something awful might happen',
  },
};

// GAD-7 is a unidimensional scale: the total score is the anxiety score; no subscales are defined (items carry no subscale field).
const items: Item[] = Object.entries(ITEM_TEXT).map(([id, text]) => ({
  id,
  text,
  options: OPTIONS,
}));

function band(
  min: number,
  max: number,
  severity: string,
  label: LocalizedString,
  description: LocalizedString,
) {
  return { min, max, severity, label, description };
}

const gad7: Questionnaire = {
  id: 'gad-7',
  name: { 'zh-CN': '广泛性焦虑障碍量表-7', en: 'Generalized Anxiety Disorder-7' },
  abbr: 'GAD-7',
  version: '1.0',
  categories: ['anxiety'],
  description: {
    'zh-CN': '7 项焦虑筛查工具，评估过去两周症状的严重程度。',
    en: '7-item anxiety screening tool measuring symptom severity over the past 2 weeks.',
  },
  instructions: {
    'zh-CN': '在过去两周里，你受到以下问题困扰的频率是？',
    en: 'Over the last 2 weeks, how often have you been bothered by the following problems?',
  },
  timeWindow: 'twoWeeks',
  citation:
    'Spitzer, R. L., Kroenke, K., Williams, J. B. W., & Löwe, B. (2006). A brief measure for assessing generalized anxiety disorder: the GAD-7. Arch Intern Med, 166(10), 1092–1097. https://doi.org/10.1001/archinte.166.10.1092',
  license: 'free to use (Pfizer released GAD-7 without copyright restriction)',
  availableLocales: ['zh-CN', 'en'],
  localeSources: {
    en: {
      kind: 'public-domain',
      source:
        'Pfizer GAD-7 screener (phqscreeners.com), free for download, use, translation, and distribution.',
    },
    'zh-CN': {
      kind: 'site-translation',
      source: '译文对照公开权威版本，由本站自行翻译、校对，如有不妥欢迎指正。',
    },
  },
  items,
  scoring: {
    subscales: [],
    total: { itemIds: ['gad1', 'gad2', 'gad3', 'gad4', 'gad5', 'gad6', 'gad7'] },
  },
  interpretation: {
    total: [
      band(
        0,
        4,
        'minimal',
        { 'zh-CN': '无/极轻微', en: 'Minimal' },
        {
          'zh-CN': '基本无焦虑症状。',
          en: 'Minimal or no anxiety symptoms.',
        },
      ),
      band(
        5,
        9,
        'mild',
        { 'zh-CN': '轻度', en: 'Mild' },
        {
          'zh-CN': '轻度焦虑症状，建议观察。',
          en: 'Mild anxiety symptoms; watchful waiting suggested.',
        },
      ),
      band(
        10,
        14,
        'moderate',
        { 'zh-CN': '中度', en: 'Moderate' },
        {
          'zh-CN': '中度焦虑症状，建议寻求专业评估。',
          en: 'Moderate anxiety symptoms; professional evaluation suggested.',
        },
      ),
      band(
        15,
        21,
        'severe',
        { 'zh-CN': '重度', en: 'Severe' },
        {
          'zh-CN': '重度焦虑症状，强烈建议尽快就医。',
          en: 'Severe anxiety symptoms; strongly consider seeking care promptly.',
        },
      ),
    ],
  },
  note: {
    'zh-CN': '7 个条目评估近两周广泛性焦虑症状的频率，常与 PHQ-9 配套使用。',
    en: '7-item tool assessing generalised anxiety symptoms over the past 2 weeks; commonly paired with the PHQ-9.',
  },
};

export default gad7;
