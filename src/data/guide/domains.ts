import type { GuideNode } from './types';

/** Domain tree (root's children = top-level categories). Covers all live scales.
 *  New scales must be registered in a leaf node (guide.test.ts enforces coverage). */
export const GUIDE_DOMAINS: GuideNode[] = [
  {
    id: 'overall',
    icon: 'layout-grid',
    label: { 'zh-CN': '想整体看看', en: 'Overall check' },
    blurb: { 'zh-CN': '做一次总体了解', en: 'Get a general overview' },
    scales: [
      {
        id: 'k10',
        mark: 'common',
        fit: { 'zh-CN': '快速了解总体困扰(10 题)', en: 'Quick overall distress (10 items)' },
      },
      {
        id: 'core-10',
        fit: { 'zh-CN': '最近一周的整体心理困扰', en: 'Overall distress in the past week' },
      },
      {
        id: 'who-5',
        fit: { 'zh-CN': '正向幸福感(分高 = 好)', en: 'Positive well-being (higher = better)' },
      },
    ],
  },
  {
    id: 'mood',
    icon: 'cloud-drizzle',
    label: { 'zh-CN': '情绪 · 心情', en: 'Mood & feelings' },
    blurb: { 'zh-CN': '低落、焦虑、情绪起伏', en: 'Low mood, anxiety, mood swings' },
    question: { 'zh-CN': '是哪一种感受更明显?', en: 'Which feels closer?' },
    children: [
      {
        id: 'low-mood',
        icon: 'cloud-drizzle',
        label: { 'zh-CN': '情绪低落 · 提不起劲', en: 'Low mood' },
        blurb: { 'zh-CN': '心情低落、失去兴趣、疲惫', en: 'Low mood, loss of interest, fatigue' },
        scales: [
          {
            id: 'phq-9',
            mark: 'common',
            fit: { 'zh-CN': '最常用 · 简短', en: 'Most common · short' },
          },
          { id: 'ces-d', fit: { 'zh-CN': '侧重近一周的感受', en: 'Focuses on the past week' } },
          {
            id: 'dass-21',
            fit: {
              'zh-CN': '想同时看抑郁 · 焦虑 · 压力',
              en: 'Depression, anxiety & stress together',
            },
          },
          {
            id: 'gds-15',
            mark: 'person',
            fit: {
              'zh-CN': '为老年人设计 · 是 / 否作答',
              en: 'Designed for older adults · yes/no',
            },
          },
        ],
      },
      {
        id: 'anxiety',
        icon: 'wind',
        label: { 'zh-CN': '焦虑 · 紧张担心', en: 'Anxiety & worry' },
        blurb: {
          'zh-CN': '紧张、坐立不安、停不下来地担心',
          en: "Tense, restless, can't stop worrying",
        },
        scales: [
          {
            id: 'gad-7',
            mark: 'common',
            fit: { 'zh-CN': '最常用 · 简短', en: 'Most common · short' },
          },
          { id: 'pswq', fit: { 'zh-CN': '总是停不下来地担心', en: "When worry won't stop" } },
          {
            id: 'dass-21',
            fit: {
              'zh-CN': '想同时看抑郁 · 焦虑 · 压力',
              en: 'Depression, anxiety & stress together',
            },
          },
          {
            id: 'scared',
            mark: 'person',
            fit: { 'zh-CN': '8–18 岁儿童青少年', en: 'Children & teens (8–18)' },
          },
        ],
      },
      {
        id: 'mood-swings',
        icon: 'waves',
        label: { 'zh-CN': '情绪起伏大', en: 'Mood swings' },
        blurb: { 'zh-CN': '在高涨与低落间明显波动', en: 'Swinging between highs and lows' },
        scales: [
          {
            id: 'mdq',
            fit: { 'zh-CN': '是否有过躁狂 / 轻躁狂的迹象', en: 'Signs of mania / hypomania' },
          },
        ],
      },
    ],
  },
  {
    id: 'stress-sleep',
    icon: 'gauge',
    label: { 'zh-CN': '压力 · 应激', en: 'Stress' },
    blurb: { 'zh-CN': '近来压力感重、应付不过来', en: 'Feeling overwhelmed lately' },
    scales: [
      {
        id: 'pss-10',
        mark: 'common',
        fit: { 'zh-CN': '最近一个月的压力感', en: 'Stress over the past month' },
      },
      {
        id: 'dass-21',
        fit: {
          'zh-CN': '想同时看抑郁 · 焦虑 · 压力',
          en: 'Depression, anxiety & stress together',
        },
      },
    ],
  },
  {
    id: 'somatic',
    icon: 'activity',
    label: { 'zh-CN': '身体反复不适', en: 'Recurring physical symptoms' },
    blurb: { 'zh-CN': '查不出原因的身体症状', en: 'Unexplained physical symptoms' },
    scales: [
      {
        id: 'phq-15',
        fit: { 'zh-CN': '查不出原因的身体症状', en: 'Unexplained physical symptoms' },
      },
    ],
  },
  {
    id: 'specific',
    icon: 'cloud-lightning',
    label: { 'zh-CN': '特定经历或困扰', en: 'Specific experiences' },
    blurb: { 'zh-CN': '创伤经历、饮酒、总觉得被针对', en: 'Trauma, drinking, feeling targeted' },
    question: { 'zh-CN': '下面哪一项更贴近?', en: 'Which is closest?' },
    children: [
      {
        id: 'trauma',
        icon: 'cloud-lightning',
        label: { 'zh-CN': '创伤经历后的反应', en: 'After a traumatic experience' },
        blurb: {
          'zh-CN': '重大事件后的闪回、警觉、回避',
          en: 'Flashbacks, hypervigilance, avoidance',
        },
        scales: [
          {
            id: 'pcl-5',
            fit: { 'zh-CN': '创伤事件后的应激反应', en: 'Reactions after a traumatic event' },
          },
        ],
      },
      {
        id: 'alcohol',
        icon: 'wine',
        label: { 'zh-CN': '饮酒习惯', en: 'Drinking habits' },
        blurb: { 'zh-CN': '想了解饮酒是否带来风险', en: 'Whether your drinking carries risk' },
        scales: [
          {
            id: 'audit',
            fit: { 'zh-CN': '饮酒相关的风险筛查', en: 'Alcohol-related risk screening' },
          },
        ],
      },
      {
        id: 'paranoia',
        icon: 'eye',
        label: { 'zh-CN': '总觉得被针对 · 多疑', en: 'Feeling watched or targeted' },
        blurb: { 'zh-CN': '常感到被注视、被针对、不安全', en: 'Feeling watched, targeted, unsafe' },
        scales: [
          {
            id: 'r-gpts',
            fit: { 'zh-CN': '关系 / 被害方面的想法', en: 'Thoughts about reference / persecution' },
          },
        ],
      },
    ],
  },
];
