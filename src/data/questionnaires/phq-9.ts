import type { LocalizedString } from '@/types/i18n';
import type { Item, Questionnaire } from '@/types/questionnaire';

const OPTIONS: { label: LocalizedString; value: number }[] = [
  { label: { 'zh-CN': '完全不会', en: 'Not at all' }, value: 0 },
  { label: { 'zh-CN': '有几天', en: 'Several days' }, value: 1 },
  { label: { 'zh-CN': '一半以上的天数', en: 'More than half the days' }, value: 2 },
  { label: { 'zh-CN': '几乎每天', en: 'Nearly every day' }, value: 3 },
];

const ITEM_TEXT: Record<string, LocalizedString> = {
  phq1: { 'zh-CN': '做事时提不起劲或没有兴趣', en: 'Little interest or pleasure in doing things' },
  phq2: { 'zh-CN': '感到心情低落、沮丧或绝望', en: 'Feeling down, depressed, or hopeless' },
  phq3: {
    'zh-CN': '入睡困难、睡不安稳，或睡眠过多',
    en: 'Trouble falling or staying asleep, or sleeping too much',
  },
  phq4: { 'zh-CN': '感觉疲倦或没有活力', en: 'Feeling tired or having little energy' },
  phq5: { 'zh-CN': '食欲不振或吃太多', en: 'Poor appetite or overeating' },
  phq6: {
    'zh-CN': '觉得自己很糟，或觉得自己是个失败者，或辜负了家人',
    en: 'Feeling bad about yourself - or that you are a failure or have let yourself or your family down',
  },
  phq7: {
    'zh-CN': '难以专注于事情，例如看报纸或看电视时',
    en: 'Trouble concentrating on things, such as reading the newspaper or watching television',
  },
  phq8: {
    'zh-CN': '动作或说话迟缓到别人可能察觉？或正好相反——烦躁或坐立不安，比平时活动明显增多',
    en: 'Moving or speaking so slowly that other people could have noticed? Or the opposite - being so fidgety or restless that you have been moving around a lot more than usual',
  },
  phq9: {
    'zh-CN': '有不如死了算了的念头，或想用某种方式伤害自己',
    en: 'Thoughts that you would be better off dead or of hurting yourself in some way',
  },
};

// PHQ-9 is a unidimensional scale: the total score is the depression score; no subscales are defined (items carry no subscale field).
const items: Item[] = Object.entries(ITEM_TEXT).map(([id, text]) => ({
  id,
  text,
  options: OPTIONS,
}));

const phq9: Questionnaire = {
  id: 'phq-9',
  name: { 'zh-CN': '患者健康问卷-9', en: 'Patient Health Questionnaire-9' },
  abbr: 'PHQ-9',
  version: '1.0',
  categories: ['depression'],
  description: {
    'zh-CN': '9 个条目的抑郁筛查工具，评估过去两周内症状的严重程度。',
    en: '9-item depression screening tool measuring symptom severity over the past 2 weeks.',
  },
  instructions: {
    'zh-CN': '在过去两周里，你受到以下问题困扰的频率是？',
    en: 'Over the last 2 weeks, how often have you been bothered by any of the following problems?',
  },
  timeWindow: 'twoWeeks',
  citation:
    'Kroenke, K., Spitzer, R. L., & Williams, J. B. (2001). The PHQ-9. J Gen Intern Med, 16(9), 606–613. https://doi.org/10.1046/j.1525-1497.2001.016009606.x',
  license: 'free to use (Pfizer released PHQ screeners without copyright restriction)',
  availableLocales: ['zh-CN', 'en'],
  localeSources: {
    en: {
      kind: 'public-domain',
      source:
        'Pfizer PHQ Screeners (phqscreeners.com), free for download, use, translation, and distribution.',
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
      itemIds: ['phq1', 'phq2', 'phq3', 'phq4', 'phq5', 'phq6', 'phq7', 'phq8', 'phq9'],
    },
  },
  interpretation: {
    total: [
      band(
        0,
        4,
        'minimal',
        { 'zh-CN': '无/极轻微', en: 'Minimal' },
        {
          'zh-CN': '基本无抑郁症状。',
          en: 'Minimal or no depressive symptoms.',
        },
      ),
      band(
        5,
        9,
        'mild',
        { 'zh-CN': '轻度', en: 'Mild' },
        {
          'zh-CN': '轻度抑郁症状，建议观察。',
          en: 'Mild depressive symptoms; watchful waiting suggested.',
        },
      ),
      band(
        10,
        14,
        'moderate',
        { 'zh-CN': '中度', en: 'Moderate' },
        {
          'zh-CN': '中度抑郁症状，建议寻求专业评估。',
          en: 'Moderate depressive symptoms; professional evaluation suggested.',
        },
      ),
      band(
        15,
        19,
        'moderately-severe',
        { 'zh-CN': '中重度', en: 'Moderately Severe' },
        {
          'zh-CN': '中重度抑郁症状，建议尽快寻求专业帮助。',
          en: 'Moderately severe symptoms; prompt professional help suggested.',
        },
      ),
      band(
        20,
        27,
        'severe',
        { 'zh-CN': '重度', en: 'Severe' },
        {
          'zh-CN': '重度抑郁症状，强烈建议尽快就医。',
          en: 'Severe symptoms; strongly consider seeking care promptly.',
        },
      ),
    ],
  },
  note: {
    'zh-CN':
      '9 个条目分别对应 DSM 抑郁发作的 9 项核心症状，评估近两周内各症状出现的频率与严重程度，是全球初级保健及临床研究中最广泛使用的抑郁筛查量表之一。',
    en: '9-item tool assessing depressive symptom frequency over the past 2 weeks; one of the most widely used depression screening instruments in primary care.',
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

export default phq9;
