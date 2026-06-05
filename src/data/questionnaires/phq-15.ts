import type { LocalizedString } from '@/types/i18n';
import type { Item, Questionnaire } from '@/types/questionnaire';

const OPTIONS: { label: LocalizedString; value: number }[] = [
  { label: { 'zh-CN': '完全不困扰', en: 'Not bothered at all' }, value: 0 },
  { label: { 'zh-CN': '有一点困扰', en: 'Bothered a little' }, value: 1 },
  { label: { 'zh-CN': '非常困扰', en: 'Bothered a lot' }, value: 2 },
];

const ITEM_TEXT: Record<string, LocalizedString> = {
  phq15_1: { 'zh-CN': '腹部疼痛', en: 'Stomach pain' },
  phq15_2: { 'zh-CN': '背部疼痛', en: 'Back pain' },
  phq15_3: {
    'zh-CN': '手臂、腿或关节（膝盖、髋部等）疼痛',
    en: 'Pain in your arms, legs, or joints (knees, hips, etc.)',
  },
  phq15_4: {
    'zh-CN': '痛经或其他经期不适（仅女性回答；不适用请选「完全不困扰」）',
    en: 'Menstrual cramps or other problems with your periods (women only; if not applicable, choose "Not bothered at all")',
  },
  phq15_5: { 'zh-CN': '头痛', en: 'Headaches' },
  phq15_6: { 'zh-CN': '胸痛', en: 'Chest pain' },
  phq15_7: { 'zh-CN': '头晕', en: 'Dizziness' },
  phq15_8: { 'zh-CN': '晕厥发作', en: 'Fainting spells' },
  phq15_9: { 'zh-CN': '心悸或心跳加速', en: 'Feeling your heart pound or race' },
  phq15_10: { 'zh-CN': '呼吸困难或气短', en: 'Shortness of breath' },
  phq15_11: {
    'zh-CN': '性生活时疼痛或性功能问题',
    en: 'Pain or problems during sexual intercourse',
  },
  phq15_12: { 'zh-CN': '便秘、大便稀溏或腹泻', en: 'Constipation, loose bowels, or diarrhea' },
  phq15_13: { 'zh-CN': '恶心、胀气或消化不良', en: 'Nausea, gas, or indigestion' },
  phq15_14: { 'zh-CN': '感觉疲倦或没有活力', en: 'Feeling tired or having little energy' },
  phq15_15: { 'zh-CN': '睡眠困难', en: 'Trouble sleeping' },
};

const items: Item[] = Object.entries(ITEM_TEXT).map(([id, text]) => ({
  id,
  text,
  options: OPTIONS,
}));

const phq15: Questionnaire = {
  id: 'phq-15',
  name: { 'zh-CN': '患者健康问卷躯体症状量表-15', en: 'Patient Health Questionnaire-15' },
  abbr: 'PHQ-15',
  version: '1.0',
  categories: ['somatic'],
  description: {
    'zh-CN': '15 项躯体症状量表，评估最近四周内常见躯体症状的困扰程度，与 PHQ-9 同属 PHQ 系列。',
    en: '15-item somatic symptom severity measure from the Patient Health Questionnaire family.',
  },
  instructions: {
    'zh-CN': '在最近四周里，以下这些问题给你带来了多大困扰？',
    en: 'During the last 4 weeks, how much have you been bothered by any of the following problems?',
  },
  timeWindow: 'fourWeeks',
  citation:
    'Kroenke, K., Spitzer, R. L., & Williams, J. B. (2002). The PHQ-15: Validity of a new measure for evaluating the severity of somatic symptoms. Psychosomatic Medicine, 64(2), 258–266. https://doi.org/10.1097/00006842-200203000-00008',
  license: '自由使用 —— Pfizer 公开发布 PHQ 系列，无版权限制',
  availableLocales: ['zh-CN', 'en'],
  localeSources: {
    en: {
      kind: 'public-domain',
      source:
        'Pfizer PHQ Screeners（phqscreeners.com），可自由下载、使用、翻译与分发；条目正文转录自 OpenScales。',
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
        'phq15_1',
        'phq15_2',
        'phq15_3',
        'phq15_4',
        'phq15_5',
        'phq15_6',
        'phq15_7',
        'phq15_8',
        'phq15_9',
        'phq15_10',
        'phq15_11',
        'phq15_12',
        'phq15_13',
        'phq15_14',
        'phq15_15',
      ],
    },
  },
  interpretation: {
    total: [
      band(
        0,
        4,
        'minimal',
        { 'zh-CN': '极轻微躯体症状', en: 'Minimal Somatic Symptoms' },
        {
          'zh-CN': '躯体症状负担极轻微。',
          en: 'Minimal somatic symptom burden.',
        },
      ),
      band(
        5,
        9,
        'mild',
        { 'zh-CN': '轻度躯体症状', en: 'Low Somatic Symptom Severity' },
        {
          'zh-CN': '躯体症状程度较轻。',
          en: 'Low somatic symptom severity.',
        },
      ),
      band(
        10,
        14,
        'moderate',
        { 'zh-CN': '中度躯体症状', en: 'Medium Somatic Symptom Severity' },
        {
          'zh-CN': '躯体症状程度中等；若症状令你感到困扰，建议寻求专业评估。',
          en: 'Medium somatic symptom severity; professional evaluation suggested if symptoms are distressing.',
        },
      ),
      band(
        15,
        30,
        'severe',
        { 'zh-CN': '重度躯体症状', en: 'High Somatic Symptom Severity' },
        {
          'zh-CN': '躯体症状程度较重，建议寻求专业评估。',
          en: 'High somatic symptom severity; professional evaluation suggested.',
        },
      ),
    ],
  },
  note: {
    'zh-CN':
      '15 个条目评估最近四周常见躯体症状的困扰程度，与 PHQ-9、GAD-7 同属 PHQ 系列。第 4 题不适用者选「完全不困扰」即可。',
    en: '15-item scale assessing somatic symptom distress over the past 4 weeks; part of the PHQ family alongside PHQ-9 and GAD-7. Item 4 can be skipped by selecting "not bothered at all" if not applicable.',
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

export default phq15;
