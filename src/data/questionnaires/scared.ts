import type { LocalizedString } from '@/types/i18n';
import type { Band, Item, Questionnaire } from '@/types/questionnaire';

// SCARED self-report version: 5 subscales and total score both reported; subscale scoring keys and cut-offs verified against multiple sources (novopsych/AACAP/OHSU, 2026-06-01).
// Designed for children and adolescents aged 8–18; Chinese text should be plain and accessible.

const OPTIONS: { label: LocalizedString; value: number }[] = [
  { label: { 'zh-CN': '不是或几乎不是', en: 'Not True or Hardly Ever True' }, value: 0 },
  {
    label: { 'zh-CN': '有时是', en: 'Somewhat True or Sometimes True' },
    value: 1,
  },
  { label: { 'zh-CN': '经常是', en: 'Very True or Often True' }, value: 2 },
];

// Subscale item assignments (numbers correspond to N in scaredN)
const SUBSCALE_ITEMS = {
  panic: [1, 6, 9, 12, 15, 18, 19, 22, 24, 27, 30, 34, 38],
  gad: [5, 7, 14, 21, 23, 28, 33, 35, 37],
  separation: [4, 8, 13, 16, 20, 25, 29, 31],
  social: [3, 10, 26, 32, 39, 40, 41],
  school: [2, 11, 17, 36],
} as const;

function subscaleOf(n: number): string {
  for (const [sub, nums] of Object.entries(SUBSCALE_ITEMS)) {
    if ((nums as readonly number[]).includes(n)) return sub;
  }
  throw new Error(`SCARED: item scared${n} not assigned to any subscale`);
}

// English item text transcribed verbatim in order from PhenX PX121802 OSD translations.en
const ITEM_EN: Record<number, string> = {
  1: 'When I feel frightened, it is hard to breathe.',
  2: 'I get headaches when I am at school.',
  3: "I don't like to be with people I don't know well.",
  4: 'I get scared if I sleep away from home.',
  5: 'I worry about other people liking me.',
  6: 'When I get frightened, I feel like passing out.',
  7: 'I am nervous.',
  8: 'I follow my mother or father wherever they go.',
  9: 'People tell me that I look nervous.',
  10: "I feel nervous with people I don't know well.",
  11: 'I get stomachaches at school.',
  12: 'When I get frightened, I feel like I am going crazy.',
  13: 'I worry about sleeping alone.',
  14: 'I worry about being as good as other kids.',
  15: 'When I get frightened, I feel like things are not real.',
  16: 'I have nightmares about something bad happening to my parents.',
  17: 'I worry about going to school.',
  18: 'When I get frightened, my heart beats fast.',
  19: 'I get shaky.',
  20: 'I have nightmares about something bad happening to me.',
  21: 'I worry about things working out for me.',
  22: 'When I get frightened, I sweat a lot.',
  23: 'I am a worrier.',
  24: 'I get really frightened for no reason at all.',
  25: 'I am afraid to be alone in the house.',
  26: "It is hard for me to talk with people I don't know well.",
  27: 'When I get frightened, I feel like I am choking.',
  28: 'People tell me that I worry too much.',
  29: "I don't like to be away from my family.",
  30: 'I am afraid of having anxiety (or panic) attacks.',
  31: 'I worry that something bad might happen to my parents.',
  32: "I feel shy with people I don't know well.",
  33: 'I worry about what is going to happen in the future.',
  34: 'When I get frightened, I feel like throwing up.',
  35: 'I worry about how well I do things.',
  36: 'I am scared to go to school.',
  37: 'I worry about things that have already happened.',
  38: 'When I get frightened, I feel dizzy.',
  39: 'I feel nervous when I am with other children or adults and I have to do something while they watch me (for example: read aloud, speak, play a game, play a sport).',
  40: "I feel nervous when I am going to parties, dances, or any place where there will be people that I don't know well.",
  41: 'I am shy.',
};

const ITEM_ZH: Record<number, string> = {
  1: '当我感到害怕时，我会呼吸困难。',
  2: '在学校时我会头痛。',
  3: '我不喜欢和不熟悉的人待在一起。',
  4: '不在家里睡觉时，我会害怕。',
  5: '我担心别人不喜欢我。',
  6: '当我感到害怕时，我会感觉快要晕过去。',
  7: '我感到紧张。',
  8: '不管爸爸妈妈去哪里，我都想跟着他们。',
  9: '别人说我看起来很紧张。',
  10: '和不熟悉的人在一起时，我会感到紧张。',
  11: '在学校时我会肚子痛。',
  12: '当我感到害怕时，我会觉得自己快要发疯了。',
  13: '我担心一个人睡觉。',
  14: '我担心自己没有别的孩子做得好。',
  15: '当我感到害怕时，我会觉得周围一切像是在做梦一样。',
  16: '我会做噩梦，梦见爸爸妈妈出事。',
  17: '我担心去上学这件事。',
  18: '当我感到害怕时，我的心跳会变得很快。',
  19: '我的身体会发抖。',
  20: '我会做噩梦，梦见自己出事。',
  21: '我担心事情不会往好的方向发展。',
  22: '当我感到害怕时，我会出很多汗。',
  23: '我是一个爱担心的人。',
  24: '我会无缘无故地突然感到非常害怕。',
  25: '我害怕一个人待在家里。',
  26: '和不熟悉的人说话对我来说很难。',
  27: '当我感到害怕时，我会觉得喉咙像被什么东西卡住了一样。',
  28: '别人说我担心得太多了。',
  29: '我不喜欢离开家人。',
  30: '我害怕会突然感到非常不舒服。',
  31: '我担心爸爸妈妈会发生什么不好的事情。',
  32: '和不熟悉的人在一起时，我会感到害羞。',
  33: '我担心将来会发生什么。',
  34: '当我感到害怕时，我会感觉想要呕吐。',
  35: '我担心自己做事做得不够好。',
  36: '我害怕去上学。',
  37: '我担心一些已经发生过的事情。',
  38: '当我感到害怕时，我会感到头晕。',
  39: '当我和其他孩子或大人在一起、需要在他们面前做某件事时（比如大声朗读、讲话、做游戏、运动），我会感到紧张。',
  40: '要去参加聚会、舞会或任何有不熟悉的人的地方时，我会感到紧张。',
  41: '我是一个害羞的人。',
};

const items: Item[] = Array.from({ length: 41 }, (_, i) => {
  const n = i + 1;
  return {
    id: `scared${n}`,
    text: { 'zh-CN': ITEM_ZH[n] as string, en: ITEM_EN[n] as string },
    options: OPTIONS,
    subscale: subscaleOf(n),
  };
});

function band(
  min: number,
  max: number,
  severity: string,
  label: LocalizedString,
  description: LocalizedString,
): Band {
  return { min, max, severity, label, description };
}

const scared: Questionnaire = {
  id: 'scared',
  name: {
    'zh-CN': '儿童焦虑相关情绪障碍筛查量表',
    en: 'Screen for Child Anxiety Related Emotional Disorders',
  },
  abbr: 'SCARED',
  version: '1.0',
  categories: ['anxiety', 'child'],
  description: {
    'zh-CN': '面向 8–18 岁儿童青少年的 41 题焦虑障碍自评筛查量表，分五个分量表。',
    en: '41-item self-report screening tool for anxiety disorders in children and adolescents aged 8–18.',
  },
  instructions: {
    'zh-CN':
      '下面列出了一些描述人们感受的句子。请读每一句话，想一想在最近三个月里，这句话符不符合你的实际情况，然后选出最贴近你的那个答案。',
    en: 'Below is a list of sentences that describe how people feel. Read each phrase and decide how true it is for you for the last 3 months.',
  },
  timeWindow: 'threeMonths',
  citation:
    'Birmaher, B., Brent, D. A., Chiappetta, L., Bridge, J., Monga, S., & Baugher, M. (1999). Psychometric properties of the Screen for Child Anxiety Related Emotional Disorders (SCARED): A replication study. Journal of the American Academy of Child and Adolescent Psychiatry, 38(10), 1230–1236.',
  license: '自由使用 —— 匹兹堡大学开发，免费用于临床与研究（须引用）',
  availableLocales: ['zh-CN', 'en'],
  localeSources: {
    en: {
      kind: 'public-domain',
      source:
        'Birmaher et al. (1999), SCARED 自评版，匹兹堡大学，免费用于临床与研究；条目正文转录自 PhenX Toolkit PX121802（OpenScales）。',
    },
    'zh-CN': {
      kind: 'authoritative',
      source:
        'Su, L., Wang, K., Fan, F., Su, Y., & Gao, X. (2008). Reliability and validity of the SCARED in Chinese children. J Anxiety Disord, 22(4), 612–621. PMID: 17628391. 题目文本与选项措辞与此经验证的简体中文版对齐，12城市1559名儿童样本。',
    },
  },
  items,
  scoring: {
    subscales: [
      {
        id: 'panic',
        name: { 'zh-CN': '惊恐发作／躯体症状', en: 'Panic / Somatic' },
        itemIds: SUBSCALE_ITEMS.panic.map((n) => `scared${n}`),
      },
      {
        id: 'gad',
        name: { 'zh-CN': '广泛性焦虑', en: 'Generalized Anxiety' },
        itemIds: SUBSCALE_ITEMS.gad.map((n) => `scared${n}`),
      },
      {
        id: 'separation',
        name: { 'zh-CN': '分离焦虑', en: 'Separation Anxiety' },
        itemIds: SUBSCALE_ITEMS.separation.map((n) => `scared${n}`),
      },
      {
        id: 'social',
        name: { 'zh-CN': '社交焦虑', en: 'Social Anxiety' },
        itemIds: SUBSCALE_ITEMS.social.map((n) => `scared${n}`),
      },
      {
        id: 'school',
        name: { 'zh-CN': '拒绝上学', en: 'School Avoidance' },
        itemIds: SUBSCALE_ITEMS.school.map((n) => `scared${n}`),
      },
    ],
    total: {
      itemIds: Array.from({ length: 41 }, (_, i) => `scared${i + 1}`),
    },
  },
  interpretation: {
    total: [
      band(
        0,
        24,
        'minimal',
        { 'zh-CN': '未达筛查阈值', en: 'Below Screening Threshold' },
        {
          'zh-CN': '总分低于焦虑障碍的筛查阈值。',
          en: 'Below the screening threshold for anxiety disorders.',
        },
      ),
      band(
        25,
        82,
        'moderate',
        { 'zh-CN': '可能存在焦虑障碍', en: 'Possible Anxiety Disorder' },
        {
          'zh-CN': '总分达到或超过筛查阈值，建议进一步评估。',
          en: 'At or above the screening threshold; further evaluation suggested.',
        },
      ),
    ],
    panic: [
      band(
        0,
        6,
        'minimal',
        { 'zh-CN': '未达分量表界值', en: 'Below Subscale Cutoff' },
        {
          'zh-CN': '分量表得分低于惊恐发作／显著躯体症状的界值。',
          en: 'Below the cutoff for panic disorder / somatic symptoms.',
        },
      ),
      band(
        7,
        26,
        'moderate',
        { 'zh-CN': '超过分量表界值', en: 'Above Subscale Cutoff' },
        {
          'zh-CN': '可能提示惊恐障碍或显著躯体症状。',
          en: 'May indicate panic disorder or significant somatic symptoms.',
        },
      ),
    ],
    gad: [
      band(
        0,
        8,
        'minimal',
        { 'zh-CN': '未达分量表界值', en: 'Below Subscale Cutoff' },
        {
          'zh-CN': '分量表得分低于广泛性焦虑的界值。',
          en: 'Below the cutoff for generalized anxiety.',
        },
      ),
      band(
        9,
        18,
        'moderate',
        { 'zh-CN': '超过分量表界值', en: 'Above Subscale Cutoff' },
        {
          'zh-CN': '可能提示广泛性焦虑障碍。',
          en: 'May indicate generalized anxiety disorder.',
        },
      ),
    ],
    separation: [
      band(
        0,
        4,
        'minimal',
        { 'zh-CN': '未达分量表界值', en: 'Below Subscale Cutoff' },
        {
          'zh-CN': '分量表得分低于分离焦虑的界值。',
          en: 'Below the cutoff for separation anxiety.',
        },
      ),
      band(
        5,
        16,
        'moderate',
        { 'zh-CN': '超过分量表界值', en: 'Above Subscale Cutoff' },
        {
          'zh-CN': '可能提示分离焦虑障碍。',
          en: 'May indicate separation anxiety disorder.',
        },
      ),
    ],
    social: [
      band(
        0,
        7,
        'minimal',
        { 'zh-CN': '未达分量表界值', en: 'Below Subscale Cutoff' },
        {
          'zh-CN': '分量表得分低于社交焦虑的界值。',
          en: 'Below the cutoff for social anxiety.',
        },
      ),
      band(
        8,
        14,
        'moderate',
        { 'zh-CN': '超过分量表界值', en: 'Above Subscale Cutoff' },
        {
          'zh-CN': '可能提示社交焦虑障碍。',
          en: 'May indicate social anxiety disorder.',
        },
      ),
    ],
    school: [
      band(
        0,
        2,
        'minimal',
        { 'zh-CN': '未达分量表界值', en: 'Below Subscale Cutoff' },
        {
          'zh-CN': '分量表得分低于拒绝上学的界值。',
          en: 'Below the cutoff for school avoidance.',
        },
      ),
      band(
        3,
        8,
        'moderate',
        { 'zh-CN': '超过分量表界值', en: 'Above Subscale Cutoff' },
        {
          'zh-CN': '可能提示显著的拒绝上学行为。',
          en: 'May indicate significant school avoidance.',
        },
      ),
    ],
  },
  note: {
    'zh-CN':
      '面向 8–18 岁儿童青少年的 41 题焦虑自评筛查量表，评估最近三个月的焦虑症状；总分与各分量表分别报告。',
    en: '41-item anxiety self-report screening scale for children and adolescents aged 8–18, assessing anxiety symptoms over the past 3 months; total and subscale scores are reported separately.',
  },
};

export default scared;
