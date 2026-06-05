import type { LocalizedString } from '@/types/i18n';
import type { Item, NormGroup, Questionnaire } from '@/types/questionnaire';

// 5-point Likert, values 1–5 (not 0–4); reverse items are recoded via item.reverse (effective = 6 - value).
const OPTIONS: { label: LocalizedString; value: number }[] = [
  { label: { 'zh-CN': '完全不符合我的情况', en: 'Not at all typical of me' }, value: 1 },
  { label: { 'zh-CN': '很少符合我的情况', en: 'Rarely typical of me' }, value: 2 },
  { label: { 'zh-CN': '有时符合我的情况', en: 'Somewhat typical of me' }, value: 3 },
  { label: { 'zh-CN': '经常符合我的情况', en: 'Often typical of me' }, value: 4 },
  { label: { 'zh-CN': '非常符合我的情况', en: 'Very typical of me' }, value: 5 },
];

const ITEM_TEXT: Record<string, LocalizedString> = {
  pswq1: {
    'zh-CN': '如果时间不足以完成所有事情，我也不会为此担忧。',
    en: 'If I do not have enough time to do everything, I do not worry about it.',
  },
  pswq2: { 'zh-CN': '我的担忧常常让我不堪重负。', en: 'My worries overwhelm me.' },
  pswq3: { 'zh-CN': '我一般不会为事情担忧。', en: 'I do not tend to worry about things.' },
  pswq4: { 'zh-CN': '很多情况都会让我感到担忧。', en: 'Many situations make me worry.' },
  pswq5: {
    'zh-CN': '我知道不应该担忧，但就是无法控制自己不去担忧。',
    en: 'I know I should not worry about things, but I just cannot help it.',
  },
  pswq6: {
    'zh-CN': '一旦承受压力，我就会担心很多。',
    en: 'When I am under pressure I worry a lot.',
  },
  pswq7: { 'zh-CN': '我脑子里总有一件事在让我担忧。', en: 'I am always worrying about something.' },
  pswq8: {
    'zh-CN': '我能轻松地将担忧的想法抛开，不再纠结。',
    en: 'I find it easy to dismiss worrisome thoughts.',
  },
  pswq9: {
    'zh-CN': '每当完成一件事，我马上就开始担忧还有那么多其他事要做。',
    en: 'As soon as I finish one task, I start to worry about everything else I have to do.',
  },
  pswq10: { 'zh-CN': '我从不为任何事担忧。', en: 'I never worry about anything.' },
  pswq11: {
    'zh-CN': '当某件事已无能为力时，我就不再为它担心了。',
    en: 'When there is nothing more I can do about a concern, I do not worry about it anymore.',
  },
  pswq12: { 'zh-CN': '我这一生一直都是个爱担心的人。', en: 'I have been a worrier all my life.' },
  pswq13: {
    'zh-CN': '我会注意到自己一直在担心各种事情。',
    en: 'I notice that I have been worrying about things.',
  },
  pswq14: { 'zh-CN': '一旦开始担心，我就停不下来。', en: 'Once I start worrying, I cannot stop.' },
  pswq15: { 'zh-CN': '我无时无刻不在担忧。', en: 'I worry all the time.' },
  pswq16: {
    'zh-CN': '对于手头的任务，我会一直担心，直到全部完成为止。',
    en: 'I worry about projects until they are all done.',
  },
};

// Reverse-scored items: pswq1, 3, 8, 10, 11.
const REVERSE = new Set(['pswq1', 'pswq3', 'pswq8', 'pswq10', 'pswq11']);

const items: Item[] = Object.entries(ITEM_TEXT).map(([id, text]) => ({
  id,
  text,
  options: OPTIONS,
  ...(REVERSE.has(id) ? { reverse: true } : {}),
}));

/**
 * Three norm groups (quartile data); sources registered in catalog.yaml validation_evidence:
 * - Non-clinical (general population): Gillis, Haaga, & Ford (1995)
 * - Social Anxiety Disorder: Fresco, Mennin, Heimberg, & Turk (2003)
 * - Generalised Anxiety Disorder: pooled sample from Behar et al. (2003) and Fresco et al. (2003)
 * Medians increase across groups (42 → 56 → 64); adjacent distributions partially overlap; quartile values pending verification.
 */
const NORM_GROUPS: NormGroup[] = [
  {
    id: 'non-clinical',
    label: { 'zh-CN': '一般人群', en: 'Non-clinical' },
    p25: 34,
    p50: 42,
    p75: 50,
    citation: 'Gillis, Haaga, & Ford (1995)',
  },
  {
    id: 'social-anxiety',
    label: { 'zh-CN': '社交焦虑', en: 'Social Anxiety' },
    p25: 46,
    p50: 56,
    p75: 66,
    citation: 'Fresco, Mennin, Heimberg, & Turk (2003)',
  },
  {
    id: 'gad',
    label: { 'zh-CN': '广泛性焦虑', en: 'Generalised Anxiety' },
    p25: 58,
    p50: 64,
    p75: 70,
    citation: 'Behar et al. (2003); Fresco et al. (2003)',
  },
];

const pswq: Questionnaire = {
  id: 'pswq',
  name: { 'zh-CN': '宾州州立大学担忧问卷', en: 'Penn State Worry Questionnaire' },
  abbr: 'PSWQ',
  // 1.1: bands changed from the common three-band scheme (low/medium/high) to norm-derived four bands + norm gradient display.
  version: '1.1',
  categories: ['anxiety'],
  description: {
    'zh-CN': '共 16 题，用于评估个体担忧特质，即对未来事件难以控制的过度担忧倾向。',
    en: '16-item measure of the trait of worry — the tendency toward excessive, hard-to-control worry about future events.',
  },
  instructions: {
    'zh-CN': '请根据每条陈述对您的一贯状态的符合程度，在 1 到 5 之间评分。',
    en: 'Rate each of the following statements on a scale of 1 to 5, indicating how typical it is of you.',
  },
  // PSWQ is a trait measure; the authoritative instructions only ask 'how typical of you', so no time window applies.
  timeWindow: 'none',
  citation:
    'Meyer, T. J., Miller, M. L., Metzger, R. L., & Borkovec, T. D. (1990). Development and validation of the Penn State Worry Questionnaire. Behaviour Research and Therapy, 28(6), 487–495. https://doi.org/10.1016/0005-7967(90)90135-6',
  license: 'Public Domain (confirmed by original author T. D. Borkovec; see CamCOPS PSWQ notes)',
  availableLocales: ['zh-CN', 'en'],
  localeSources: {
    en: {
      kind: 'public-domain',
      source: 'Meyer et al. (1990), PSWQ, public domain (CamCOPS PSWQ documentation).',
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
  // Norm-derived four bands: cut at each group's p25 (34 / 46 / 58), covering 16–80.
  // No cut-offs appear in the original paper; these bands are used only for history-chip/trend-chart colouring and descriptive text.
  // The primary display on the results page is the norm gradient scale (norms field + NormGradientScale component).
  interpretation: {
    total: [
      band(
        16,
        33,
        'below-typical',
        { 'zh-CN': '低于一般人群范围', en: 'Below typical range' },
        {
          'zh-CN': '担忧水平低于多数成年人——未达到一般人群（非临床）的第 25 百分位。',
          en: 'Worry is lower than that of most adults — below the 25th percentile of the general (non-clinical) population.',
        },
      ),
      band(
        34,
        45,
        'typical',
        { 'zh-CN': '一般人群典型范围', en: 'Typical adult range' },
        {
          'zh-CN':
            '担忧水平与多数成年人相当——处于一般人群（非临床）第 25 百分位以上的典型范围，未达到社交焦虑人群的典型水平。',
          en: 'Worry is comparable to that of most adults — within the typical range (above the 25th percentile) of the general (non-clinical) population, and below the typical range of people with Social Anxiety Disorder.',
        },
      ),
      band(
        46,
        57,
        'sad-range',
        { 'zh-CN': '与社交焦虑人群相当', en: 'Social Anxiety range' },
        {
          'zh-CN':
            '担忧水平偏高——达到了社交焦虑障碍人群的典型范围（该组第 25 百分位以上），可留意担忧对日常生活的影响。',
          en: 'Worry is elevated — at or above the 25th percentile of people diagnosed with Social Anxiety Disorder (within their typical range). Consider how worry affects your daily life.',
        },
      ),
      band(
        58,
        80,
        'gad-range',
        { 'zh-CN': '与广泛性焦虑人群相当', en: 'Generalised Anxiety range' },
        {
          'zh-CN':
            '担忧水平明显偏高——达到了广泛性焦虑障碍人群的典型范围（该组第 25 百分位以上），建议关注，并考虑寻求专业评估。',
          en: 'Worry is markedly elevated — at or above the 25th percentile of people diagnosed with Generalised Anxiety Disorder (within their typical range). Attention is suggested; consider seeking a professional assessment.',
        },
      ),
    ],
  },
  // Norm gradient: 25th–75th percentile range + median for each reference group; MID = 6 points
  // (half the non-clinical SD ≈ 11.5, following the 0.5 SD rule from Norman et al. 2003).
  norms: {
    total: { groups: NORM_GROUPS, mid: 6 },
  },
  note: {
    'zh-CN':
      '16 个条目专门测量「担忧」这一特质的强度与频率，采用 1–5 级评分，其中 5 题为反向计分；结果以三组参考人群（一般人群/社交焦虑/广泛性焦虑）的常模分布为参照展示，而非诊断切点。',
    en: '16-item questionnaire measuring the intensity and frequency of worry as a trait, rated 1–5 (5 items reverse-scored). Results are shown relative to norms from three reference groups — non-clinical, social anxiety, and generalised anxiety — rather than diagnostic cut-offs.',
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

export default pswq;
