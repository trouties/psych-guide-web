import type { LocalizedString } from '@/types/i18n';
import type { Band, Item, Questionnaire } from '@/types/questionnaire';

const OPTIONS: { label: LocalizedString; value: number }[] = [
  { label: { 'zh-CN': '完全不适用', en: 'Did not apply to me at all' }, value: 0 },
  {
    label: {
      'zh-CN': '在一定程度上或有时适用',
      en: 'Applied to me to some degree, or some of the time',
    },
    value: 1,
  },
  {
    label: {
      'zh-CN': '相当程度适用，或相当多时间适用',
      en: 'Applied to me to a considerable degree, or a good part of time',
    },
    value: 2,
  },
  {
    label: {
      'zh-CN': '非常适用，或大部分时间适用',
      en: 'Applied to me very much, or most of the time',
    },
    value: 3,
  },
];

// Simplified Chinese adapted from the UNSW Hong Kong Traditional Chinese translation (site-translation, pending review).
const ITEM_TEXT: Record<string, LocalizedString> = {
  d1: { 'zh-CN': '我觉得很难让自己放松下来', en: 'I found it hard to wind down' },
  d2: { 'zh-CN': '我感到口干', en: 'I was aware of dryness of my mouth' },
  d3: {
    'zh-CN': '我好像不能再有任何愉快、舒畅的感觉',
    en: "I couldn't seem to experience any positive feeling at all",
  },
  d4: {
    'zh-CN': '我感到呼吸困难（例如即使没有运动也感到气促或透不过气）',
    en: 'I experienced breathing difficulty (for example, excessively rapid breathing, breathlessness in the absence of physical exertion)',
  },
  d5: {
    'zh-CN': '我感到很难主动去开始做事',
    en: 'I found it difficult to work up the initiative to do things',
  },
  d6: { 'zh-CN': '我对事情往往反应过度', en: 'I tended to over-react to situations' },
  d7: {
    'zh-CN': '我感到颤抖（例如手抖）',
    en: 'I experienced trembling (for example, in the hands)',
  },
  d8: {
    'zh-CN': '我觉得自己因紧张而大量消耗精力',
    en: 'I felt that I was using a lot of nervous energy',
  },
  d9: {
    'zh-CN': '我担心一些会让自己惊慌或出丑的场合',
    en: 'I was worried about situations in which I might panic and make a fool of myself',
  },
  d10: {
    'zh-CN': '我觉得自己对将来没有什么可盼望的',
    en: 'I felt that I had nothing to look forward to',
  },
  d11: { 'zh-CN': '我发现自己变得烦躁不安', en: 'I found myself getting agitated' },
  d12: { 'zh-CN': '我感到很难放松自己', en: 'I found it difficult to relax' },
  d13: { 'zh-CN': '我感到情绪低落、沮丧', en: 'I felt down-hearted and blue' },
  d14: {
    'zh-CN': '我无法容忍任何妨碍我继续做事的事情',
    en: 'I was intolerant of anything that kept me from getting on with what I was doing',
  },
  d15: { 'zh-CN': '我感到自己快要惊慌了', en: 'I felt I was close to panic' },
  d16: {
    'zh-CN': '我对任何事都提不起劲',
    en: 'I was unable to become enthusiastic about anything',
  },
  d17: { 'zh-CN': '我觉得自己作为一个人没什么价值', en: "I felt I wasn't worth much as a person" },
  d18: { 'zh-CN': '我发觉自己很容易被激怒', en: 'I felt that I was rather touchy' },
  d19: {
    'zh-CN': '我察觉到自己在没有明显体力活动时，心脏仍有异常跳动（例如心跳加速或心跳漏拍的感觉）',
    en: 'I was aware of the action of my heart in the absence of physical exertion (for example, sense of heart rate increase, heart missing a beat)',
  },
  d20: { 'zh-CN': '我无缘无故地感到害怕', en: 'I felt scared without any good reason' },
  d21: { 'zh-CN': '我感到生命毫无意义', en: 'I felt that life was meaningless' },
};

const SUBSCALE_ITEMS = {
  depression: ['d3', 'd5', 'd10', 'd13', 'd16', 'd17', 'd21'],
  anxiety: ['d2', 'd4', 'd7', 'd9', 'd15', 'd19', 'd20'],
  stress: ['d1', 'd6', 'd8', 'd11', 'd12', 'd14', 'd18'],
} as const;

function subscaleOf(id: string): string {
  for (const [sub, ids] of Object.entries(SUBSCALE_ITEMS)) {
    if ((ids as readonly string[]).includes(id)) return sub;
  }
  throw new Error(`DASS-21: item ${id} not assigned to any subscale`);
}

const items: Item[] = Object.entries(ITEM_TEXT).map(([id, text]) => ({
  id,
  text,
  options: OPTIONS,
  subscale: subscaleOf(id),
}));

function band(
  min: number,
  max: number,
  severity: string,
  label: LocalizedString,
  description: LocalizedString,
): Band {
  return { min, max, severity, label, description };
}

// Severity labels reused across DASS five bands; descriptions kept short.
const L = {
  normal: { 'zh-CN': '正常', en: 'Normal' },
  mild: { 'zh-CN': '轻度', en: 'Mild' },
  moderate: { 'zh-CN': '中度', en: 'Moderate' },
  severe: { 'zh-CN': '重度', en: 'Severe' },
  extreme: { 'zh-CN': '极重度', en: 'Extremely Severe' },
};
const D = (zh: string, en: string): LocalizedString => ({ 'zh-CN': zh, en });

const dass21: Questionnaire = {
  id: 'dass-21',
  name: { 'zh-CN': '抑郁-焦虑-压力量表-21', en: 'Depression Anxiety Stress Scales-21' },
  abbr: 'DASS-21',
  version: '1.0',
  categories: ['depression', 'anxiety', 'stress'],
  description: {
    'zh-CN': '21 项量表，分别评估抑郁、焦虑、压力三个维度（各 7 题）。',
    en: '21-item scale measuring depression, anxiety, and stress (7 items each).',
  },
  instructions: {
    'zh-CN':
      '请阅读以下每一项陈述，并指出在过去一周内该陈述适用于你的程度。答案没有对错，不要在任何一项上花太多时间。',
    en: 'Please read each statement and indicate how much the statement applied to you over the past week. There are no right or wrong answers. Do not spend too much time on any statement.',
  },
  timeWindow: 'oneWeek',
  citation:
    'Lovibond, S. H., & Lovibond, P. F. (1995). Manual for the Depression Anxiety Stress Scales (2nd ed.). Sydney: Psychology Foundation. (DASS-21 short form)',
  license: 'Public Domain (DASS is in the public domain; UNSW Psychology Foundation)',
  availableLocales: ['zh-CN', 'en'],
  localeSources: {
    en: {
      kind: 'public-domain',
      source: 'Lovibond & Lovibond (1995), DASS-21, public domain (www2.psy.unsw.edu.au/dass).',
    },
    'zh-CN': {
      kind: 'site-translation',
      source: '本站据 UNSW 香港繁体译本转写并审校的简体中文版本。',
    },
  },
  items,
  scoring: {
    subscales: [
      {
        id: 'depression',
        name: { 'zh-CN': '抑郁', en: 'Depression' },
        itemIds: [...SUBSCALE_ITEMS.depression],
        multiplier: 2,
      },
      {
        id: 'anxiety',
        name: { 'zh-CN': '焦虑', en: 'Anxiety' },
        itemIds: [...SUBSCALE_ITEMS.anxiety],
        multiplier: 2,
      },
      {
        id: 'stress',
        name: { 'zh-CN': '压力', en: 'Stress' },
        itemIds: [...SUBSCALE_ITEMS.stress],
        multiplier: 2,
      },
    ],
    total: { itemIds: [] }, // DASS does not report a total score; subscale scores only.
  },
  interpretation: {
    // Ranges are the ×2 scaled scores (each subscale 0–42), derived from the ×2 cut-offs in the .osd dimension descriptions.
    depression: [
      band(
        0,
        9,
        'normal',
        L.normal,
        D('抑郁维度处于正常范围。', 'Depression in the normal range.'),
      ),
      band(10, 13, 'mild', L.mild, D('轻度抑郁。', 'Mild depression.')),
      band(
        14,
        20,
        'moderate',
        L.moderate,
        D('中度抑郁，建议专业评估。', 'Moderate depression; evaluation suggested.'),
      ),
      band(
        21,
        27,
        'severe',
        L.severe,
        D('重度抑郁，建议寻求专业帮助。', 'Severe depression; seek help.'),
      ),
      band(
        28,
        42,
        'extremely-severe',
        L.extreme,
        D('极重度抑郁，强烈建议就医。', 'Extremely severe; seek care promptly.'),
      ),
    ],
    anxiety: [
      band(0, 7, 'normal', L.normal, D('焦虑维度处于正常范围。', 'Anxiety in the normal range.')),
      band(8, 9, 'mild', L.mild, D('轻度焦虑。', 'Mild anxiety.')),
      band(
        10,
        14,
        'moderate',
        L.moderate,
        D('中度焦虑，建议专业评估。', 'Moderate anxiety; evaluation suggested.'),
      ),
      band(
        15,
        19,
        'severe',
        L.severe,
        D('重度焦虑，建议尽快专业帮助。', 'Severe anxiety; seek help.'),
      ),
      band(
        20,
        42,
        'extremely-severe',
        L.extreme,
        D('极重度焦虑，强烈建议就医。', 'Extremely severe; seek care promptly.'),
      ),
    ],
    stress: [
      band(0, 14, 'normal', L.normal, D('压力维度处于正常范围。', 'Stress in the normal range.')),
      band(15, 18, 'mild', L.mild, D('轻度压力。', 'Mild stress.')),
      band(
        19,
        25,
        'moderate',
        L.moderate,
        D('中度压力，建议关注调节。', 'Moderate stress; consider coping support.'),
      ),
      band(
        26,
        33,
        'severe',
        L.severe,
        D('重度压力，建议尽快专业帮助。', 'Severe stress; seek help.'),
      ),
      band(
        34,
        42,
        'extremely-severe',
        L.extreme,
        D('极重度压力，强烈建议就医。', 'Extremely severe; seek care promptly.'),
      ),
    ],
  },
  note: {
    'zh-CN':
      '分抑郁、焦虑、压力三个子量表，各 7 题分别计分，不报合并总分；各子量表原始分 ×2 后与完整版 DASS-42 常模对齐。',
    en: 'Contains depression, anxiety, and stress subscales (7 items each) scored separately; no combined total is reported. Each subscale raw score is multiplied by 2 to align with DASS-42 norms.',
  },
};

export default dass21;
