import type { LocalizedString } from '@/types/i18n';
import type { Item, Questionnaire } from '@/types/questionnaire';

const OPTIONS: { label: LocalizedString; value: number }[] = [
  { label: { 'zh-CN': '完全没有', en: 'Not at all' }, value: 0 },
  { label: { 'zh-CN': '有些', en: 'A little bit' }, value: 1 },
  { label: { 'zh-CN': '中等', en: 'Moderately' }, value: 2 },
  { label: { 'zh-CN': '相当多', en: 'Quite a bit' }, value: 3 },
  { label: { 'zh-CN': '极为严重', en: 'Extremely' }, value: 4 },
];

const ITEM_TEXT: Record<string, LocalizedString> = {
  pcl1: {
    'zh-CN': '反复出现有关那次有压力的经历的、令人不安的、不由自主的记忆？',
    en: 'Repeated, disturbing, and unwanted memories of the stressful experience?',
  },
  pcl2: {
    'zh-CN': '反复出现有关那次有压力的经历的、令人不安的噩梦？',
    en: 'Repeated, disturbing dreams of the stressful experience?',
  },
  pcl3: {
    'zh-CN': '突然感觉或举止像是那次有压力的经历正在重演（仿佛你真的回到了当时，再次经历那一切）？',
    en: 'Suddenly feeling or acting as if the stressful experience were actually happening again (as if you were actually back there reliving it)?',
  },
  pcl4: {
    'zh-CN': '当某些事物让你想起那次有压力的经历时，感到非常痛苦？',
    en: 'Feeling very upset when something reminded you of the stressful experience?',
  },
  pcl5: {
    'zh-CN':
      '当某些事物让你想起那次有压力的经历时，出现强烈的躯体反应（例如，心跳加速、呼吸困难、出汗）？',
    en: 'Having strong physical reactions when something reminded you of the stressful experience (for example, heart pounding, trouble breathing, sweating)?',
  },
  pcl6: {
    'zh-CN': '回避那次有压力的经历的内部触发物（例如，相关的想法、情绪或身体感觉）？',
    en: 'Avoiding internal reminders of the stressful experience (for example, thoughts, feelings, or physical sensations)?',
  },
  pcl7: {
    'zh-CN': '回避那次有压力的经历的外部触发物（例如，相关的人物、地点、对话、活动、物品或情境）？',
    en: 'Avoiding external reminders of the stressful experience (for example, people, places, conversations, activities, objects, or situations)?',
  },
  pcl8: {
    'zh-CN': '难以回想起那次有压力的经历的某些重要部分？',
    en: 'Trouble remembering important parts of the stressful experience?',
  },
  pcl9: {
    'zh-CN':
      '对自己、他人或这个世界持有强烈的负面信念（例如，出现类似这样的想法：我很坏、我有严重的问题、没有人值得信任、这个世界到处都是危险）？',
    en: 'Having strong negative beliefs about yourself, other people, or the world (for example, having thoughts such as: I am bad, there is something seriously wrong with me, no one can be trusted, the world is completely dangerous)?',
  },
  pcl10: {
    'zh-CN': '将那次有压力的经历或其后发生的事归咎于自己或他人？',
    en: 'Blaming yourself or someone else for the stressful experience or what happened after it?',
  },
  pcl11: {
    'zh-CN': '出现强烈的负面情绪，如恐惧、惊骇、愤怒、内疚或羞愧？',
    en: 'Having strong negative feelings such as fear, horror, anger, guilt, or shame?',
  },
  pcl12: {
    'zh-CN': '对以前喜欢的活动失去兴趣？',
    en: 'Loss of interest in activities that you used to enjoy?',
  },
  pcl13: {
    'zh-CN': '感到与他人疏远或隔绝？',
    en: 'Feeling distant or cut off from other people?',
  },
  pcl14: {
    'zh-CN': '难以体验正面情感（例如，无法感到快乐，或对亲近的人难以产生爱的感受）？',
    en: 'Trouble experiencing positive feelings (for example, being unable to feel happiness or have loving feelings for people close to you)?',
  },
  pcl15: {
    'zh-CN': '出现易怒行为、愤怒爆发或攻击性行为？',
    en: 'Irritable behavior, angry outbursts, or acting aggressively?',
  },
  pcl16: {
    'zh-CN': '冒过多风险或做出可能伤害自己的事情？',
    en: 'Taking too many risks or doing things that could cause you harm?',
  },
  pcl17: {
    'zh-CN': '处于高度警觉状态，时刻保持戒备？',
    en: 'Being “superalert” or watchful or on guard?',
  },
  pcl18: {
    'zh-CN': '感到神经紧绷，或容易受到惊吓？',
    en: 'Feeling jumpy or easily startled?',
  },
  pcl19: {
    'zh-CN': '难以集中注意力？',
    en: 'Having difficulty concentrating?',
  },
  pcl20: {
    'zh-CN': '难以入睡或难以维持睡眠？',
    en: 'Trouble falling or staying asleep?',
  },
};

const items: Item[] = Object.entries(ITEM_TEXT).map(([id, text]) => ({
  id,
  text,
  options: OPTIONS,
}));

const pcl5: Questionnaire = {
  id: 'pcl-5',
  name: { 'zh-CN': 'PTSD 检查表（DSM-5）', en: 'PTSD Checklist for DSM-5' },
  abbr: 'PCL-5',
  version: '1.0',
  categories: ['ptsd'],
  description: {
    'zh-CN': 'DSM-5 创伤后应激障碍症状的 20 项自评问卷，评估过去一个月内的症状严重程度。',
    en: '20-item self-report measure of DSM-5 PTSD symptoms over the past month.',
  },
  instructions: {
    'zh-CN':
      '以下列举了人们在经历一次极度有压力的事件后有时会出现的问题。请把你经历过的最痛苦的那次事件放在心里，仔细阅读每一个问题，指出在过去一个月里，这些问题对你的困扰程度。',
    en: 'The following is a list of problems that people sometimes have in response to a very stressful experience. Keeping your worst event in mind, please read each problem carefully and indicate how much you have been bothered by that problem in the past month.',
  },
  timeWindow: 'oneMonth',
  citation:
    'Weathers, F. W., Litz, B. T., Keane, T. M., Palmieri, P. A., Marx, B. P., & Schnurr, P. P. (2013). The PTSD Checklist for DSM-5 (PCL-5). National Center for PTSD. https://www.ptsd.va.gov',
  license: '公有领域 —— 美国政府作品（VA National Center for PTSD）',
  availableLocales: ['zh-CN', 'en'],
  localeSources: {
    en: {
      kind: 'public-domain',
      source:
        'Weathers et al. (2013), PCL-5，VA National Center for PTSD，公有领域；条目正文转录自 OpenScales。',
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
        'pcl1',
        'pcl2',
        'pcl3',
        'pcl4',
        'pcl5',
        'pcl6',
        'pcl7',
        'pcl8',
        'pcl9',
        'pcl10',
        'pcl11',
        'pcl12',
        'pcl13',
        'pcl14',
        'pcl15',
        'pcl16',
        'pcl17',
        'pcl18',
        'pcl19',
        'pcl20',
      ],
    },
  },
  interpretation: {
    total: [
      band(
        0,
        32,
        'minimal',
        { 'zh-CN': '低于可能 PTSD 的阈值', en: 'Below Probable PTSD Threshold' },
        {
          'zh-CN': '得分低于临床常用的可能创伤后应激障碍筛查阈值。',
          en: 'Below the commonly used threshold for probable PTSD.',
        },
      ),
      band(
        33,
        80,
        'moderately-severe',
        { 'zh-CN': '可能存在 PTSD', en: 'Probable PTSD' },
        {
          'zh-CN': '得分达到或超过临床常用的可能创伤后应激障碍筛查阈值，建议寻求专业评估。',
          en: 'At or above the commonly used threshold for probable PTSD; professional evaluation suggested.',
        },
      ),
    ],
  },
  note: {
    'zh-CN': '20 个条目评估近一个月的创伤后应激症状，对应 DSM-5 的四个症状簇，用于 18 岁以上成人。',
    en: "20-item checklist assessing PTSD symptoms over the past month corresponding to DSM-5's four symptom clusters, for adults aged 18 and above.",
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

export default pcl5;
