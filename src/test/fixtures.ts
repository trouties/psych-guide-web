import type { Questionnaire } from '@/types/questionnaire';

/** Minimal valid questionnaire: 2 items, 1 subscale + total, bilingual zh-CN/en. Reused by validation and scoring tests. */
export function makeValidQuestionnaire(): Questionnaire {
  return {
    id: 'fixture-2',
    name: { 'zh-CN': '示例量表', en: 'Fixture Scale' },
    abbr: 'FIX-2',
    version: '1.0',
    categories: ['test'],
    description: { 'zh-CN': '用于测试', en: 'For tests' },
    instructions: { 'zh-CN': '请作答', en: 'Please answer' },
    timeWindow: 'none',
    citation: 'Test fixture',
    license: 'Public Domain',
    availableLocales: ['zh-CN', 'en'],
    localeSources: {
      'zh-CN': { kind: 'site-translation', source: '本站翻译' },
      en: { kind: 'public-domain', source: 'Test' },
    },
    items: [
      {
        id: 'q1',
        text: { 'zh-CN': '题一', en: 'Item 1' },
        options: [
          { label: { 'zh-CN': '否', en: 'No' }, value: 0 },
          { label: { 'zh-CN': '是', en: 'Yes' }, value: 1 },
        ],
        subscale: 's1',
      },
      {
        id: 'q2',
        text: { 'zh-CN': '题二', en: 'Item 2' },
        options: [
          { label: { 'zh-CN': '否', en: 'No' }, value: 0 },
          { label: { 'zh-CN': '是', en: 'Yes' }, value: 1 },
        ],
        subscale: 's1',
      },
    ],
    scoring: {
      subscales: [{ id: 's1', name: { 'zh-CN': '维度一', en: 'Sub 1' }, itemIds: ['q1', 'q2'] }],
      total: { itemIds: ['q1', 'q2'] },
    },
    interpretation: {
      total: [
        {
          min: 0,
          max: 1,
          severity: 'low',
          label: { 'zh-CN': '低', en: 'Low' },
          description: { 'zh-CN': '低分', en: 'Low score' },
        },
        {
          min: 2,
          max: 2,
          severity: 'high',
          label: { 'zh-CN': '高', en: 'High' },
          description: { 'zh-CN': '高分', en: 'High score' },
        },
      ],
      s1: [
        {
          min: 0,
          max: 1,
          severity: 'low',
          label: { 'zh-CN': '低', en: 'Low' },
          description: { 'zh-CN': '低', en: 'Low' },
        },
        {
          min: 2,
          max: 2,
          severity: 'high',
          label: { 'zh-CN': '高', en: 'High' },
          description: { 'zh-CN': '高', en: 'High' },
        },
      ],
    },
  };
}
