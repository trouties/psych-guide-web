import type { LocalizedString } from '@/types/i18n';
import type { Band, IndexSpec, Item, Questionnaire } from '@/types/questionnaire';

// MDQ (Mood Disorder Questionnaire): a self-report "screening" tool for bipolar spectrum disorder (screening only, not diagnostic).
// Structure: Part 1 (13 yes/no symptom items) + Part 2 (co-occurrence item) + Part 3 (four-level functional impairment item).
// Standard positive screen (Hirschfeld et al. 2000 English original): Part 1 "Yes" count ≥ 7 AND Part 2 = Yes AND Part 3 ≥ Moderate,
// all three conditions met simultaneously → positive screen. The engine expresses this via a verdict index (cross-part AND).
// Original Q4/Q5 (family history / prior diagnosis) are not included: they do not contribute to scoring and are absent from the authoritative Chinese translation (Gan et al. 2012).

/** Yes/No options for Part 1 and Part 2 (value 0/1). */
const OPT_YESNO: { label: LocalizedString; value: number }[] = [
  { label: { 'zh-CN': '否', en: 'No' }, value: 0 },
  { label: { 'zh-CN': '是', en: 'Yes' }, value: 1 },
];

/** Part 3 functional impairment, four levels (value 0–3). */
const OPT_IMPAIRMENT: { label: LocalizedString; value: number }[] = [
  { label: { 'zh-CN': '无影响', en: 'No problem' }, value: 0 },
  { label: { 'zh-CN': '轻微的影响', en: 'Minor problem' }, value: 1 },
  { label: { 'zh-CN': '中等程度的影响', en: 'Moderate problem' }, value: 2 },
  { label: { 'zh-CN': '严重的影响', en: 'Serious problem' }, value: 3 },
];

/** The 13 symptom items of Part 1 (all assigned to subscale "part1"). Text continues from the instruction "…there was a period of time when you were not your usual self, for example:". */
const SYMPTOMS: { id: string; text: LocalizedString }[] = [
  {
    id: 'mdq1',
    text: {
      'zh-CN': '感觉心情特别好或非常兴奋，以致别人觉得您有点不正常，或者由于太兴奋导致您惹来麻烦？',
      en: '…you felt so good or so hyper that other people thought you were not your normal self, or you were so hyper that you got into trouble?',
    },
  },
  {
    id: 'mdq2',
    text: {
      'zh-CN': '变得非常易激惹，以致对别人大声喊叫，甚至争吵或者打架？',
      en: '…you were so irritable that you shouted at people or started fights or arguments?',
    },
  },
  {
    id: 'mdq3',
    text: {
      'zh-CN': '感觉到比以往更自信？',
      en: '…you felt much more self-confident than usual?',
    },
  },
  {
    id: 'mdq4',
    text: {
      'zh-CN': '睡眠时间比平时明显减少，却没有睡不够的感觉？',
      en: "…you got much less sleep than usual and found you didn't really miss it?",
    },
  },
  {
    id: 'mdq5',
    text: {
      'zh-CN': '比平时更加健谈，而且讲话的速度比平时快？',
      en: '…you were much more talkative or spoke much faster than usual?',
    },
  },
  {
    id: 'mdq6',
    text: {
      'zh-CN': '思维变得十分敏捷，感觉无法将自己的思维慢下来？',
      en: "…thoughts raced through your head or you couldn't slow your mind down?",
    },
  },
  {
    id: 'mdq7',
    text: {
      'zh-CN': '注意力容易受外界的干扰，以致无法集中或专注于某一件事情上？',
      en: '…you were so easily distracted by things around you that you had trouble concentrating or staying on track?',
    },
  },
  {
    id: 'mdq8',
    text: {
      'zh-CN': '精力比平时更加充沛？',
      en: '…you had much more energy than usual?',
    },
  },
  {
    id: 'mdq9',
    text: {
      'zh-CN': '比平时更加活跃，或做更多的事情，如变得乐于助人、爱管闲事？',
      en: '…you were much more active or did many more things than usual?',
    },
  },
  {
    id: 'mdq10',
    text: {
      'zh-CN': '社交或户外活动明显增多，如半夜打电话与朋友聊天？',
      en: '…you were much more social or outgoing than usual, for example, you telephoned friends in the middle of the night?',
    },
  },
  {
    id: 'mdq11',
    text: {
      'zh-CN': '性欲比平时增强，对他人产生更多性方面的兴趣？',
      en: '…you were much more interested in sex than usual?',
    },
  },
  {
    id: 'mdq12',
    text: {
      'zh-CN': '做一些对您来说不寻常的，或别人认为是多余的、愚蠢的或冒险的事情？',
      en: '…you did things that were unusual for you or that other people might have thought were excessive, foolish, or risky?',
    },
  },
  {
    id: 'mdq13',
    text: {
      'zh-CN': '挥霍无度、花钱大手大脚，以致使自己或家庭陷入经济困境？',
      en: '…spending money got you or your family into trouble?',
    },
  },
];

const items: Item[] = [
  ...SYMPTOMS.map((s) => ({ id: s.id, text: s.text, options: OPT_YESNO, subscale: 'part1' })),
  {
    // Part 2: co-occurrence item (not assigned to any subscale; used only in the verdict condition).
    id: 'mdq_co',
    text: {
      'zh-CN':
        '如果您在上述题目中有多条选择了「是」，这些曾经发生过的事情，是否曾在同一时间段内同时发生？',
      en: 'If you checked YES to more than one of the above, have several of these ever happened during the same period of time?',
    },
    options: OPT_YESNO,
  },
  {
    // Part 3: functional impairment (not assigned to any subscale; used only in the verdict condition).
    id: 'mdq_imp',
    text: {
      'zh-CN':
        '上述曾经发生的事情对您的影响有多大——例如无法上班；招致家庭矛盾、经济困境或官司缠身；与人争吵或斗殴、人际关系紧张？请选择最符合您的一项。',
      en: 'How much of a problem did any of these cause you — like being unable to work; having family, money, or legal troubles; getting into arguments or fights? Please choose one.',
    },
    options: OPT_IMPAIRMENT,
  },
];

const PART1_IDS = SYMPTOMS.map((s) => s.id);

const indices: IndexSpec[] = [
  {
    id: 'verdict',
    name: { 'zh-CN': '筛查结果', en: 'Screen Result' },
    kind: 'verdict',
    itemIds: [...PART1_IDS, 'mdq_co', 'mdq_imp'],
    // Standard three-part positive screen: Part 1 'Yes' count ≥ 7 AND Part 2 = Yes AND Part 3 ≥ Moderate, all conditions met simultaneously.
    conditions: [
      { itemIds: PART1_IDS, min: 7 },
      { itemIds: ['mdq_co'], min: 1 },
      { itemIds: ['mdq_imp'], min: 2 },
    ],
    domainMin: 0,
    domainMax: 1,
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

const mdq: Questionnaire = {
  id: 'mdq',
  name: { 'zh-CN': '心境障碍问卷', en: 'Mood Disorder Questionnaire' },
  abbr: 'MDQ',
  version: '1.0',
  categories: ['bipolar'],
  description: {
    'zh-CN': '双相谱系障碍的自评筛查量表，由共计 15 个条目构成。',
    en: 'A self-report screening tool for bipolar spectrum disorder: 13 manic/hypomanic symptom items plus questions on symptom co-occurrence and functional impairment. Low sensitivity, high specificity — a positive screen warrants further clinical evaluation and is not a diagnosis.',
  },
  instructions: {
    'zh-CN': '请回想您的一生中，是否曾经有一段时间感觉自己跟平时不一样，例如：',
    en: 'Has there ever been a period of time when you were not your usual self and…',
  },
  // Lifetime recall ('Has there ever been a time when…'); no fixed assessment time window.
  timeWindow: 'none',
  citation: `Hirschfeld, R. M. A., Williams, J. B. W., Spitzer, R. L., et al. (2000). Development and validation of a screening instrument for bipolar spectrum disorder: the Mood Disorder Questionnaire. American Journal of Psychiatry, 157(11), 1873–1875. https://doi.org/10.1176/appi.ajp.157.11.1873
    Yang, H.-C., Liu, T.-B., Rong, H., et al. (2014). Evaluation of Mood Disorder Questionnaire (MDQ) in patients with mood disorders: a multicenter trial across China. PLoS ONE, 9(4), e91895. https://doi.org/10.1371/journal.pone.0091895
    Gan, Z., Han, Z., Li, K., et al. (2012). Validation of the Chinese version of the Mood Disorder Questionnaire for screening bipolar disorder among patients with a current depressive episode. BMC Psychiatry, 12, 8. https://doi.org/10.1186/1471-244X-12-8`,
  license:
    '© 2000 The University of Texas Medical Branch（UTMB）—— 标准发行版可全文转发，须保留版权声明并署名，仅供筛查、非诊断；中文版（甘照宇等 2012，BMC Psychiatry）以 CC BY 2.0 开放获取，经原版开发者之一授权翻译。本站非商业自评使用。',
  availableLocales: ['zh-CN', 'en'],
  localeSources: {
    en: {
      kind: 'public-domain',
      source:
        'Hirschfeld et al. (2000)，MDQ；条目正文转录自 © UTMB 标准发行版（SADAG / IBPF 公开 PDF）。未收录原版 Q4/Q5（家族史 / 既往诊断，不计分）。',
    },
    'zh-CN': {
      kind: 'authoritative',
      source: `甘照宇等 (2012) 中文版（BMC Psychiatry，CC BY 2.0，经原版开发者之一授权并回译校订）。切点来自英文原版。
        第 11 题原译「性欲比平时增强，对异性特别感兴趣」，本站改为「性欲比平时增强，对他人产生更多性方面的兴趣」，以贴合英文原意「more interested in sex」并避免对性取向的预设。`,
    },
  },
  items,
  scoring: {
    subscales: [
      {
        id: 'part1',
        name: { 'zh-CN': '症状数', en: 'Symptom Count' },
        itemIds: PART1_IDS,
      },
    ],
    total: { itemIds: [] },
    indices,
  },
  interpretation: {
    part1: [
      band(
        0,
        6,
        'below-cutoff',
        { 'zh-CN': '低于界值', en: 'Below cutoff' },
        {
          'zh-CN': '症状数未达界值，此数据为主要筛查依据。',
          en: 'Symptoms endorsed is below the cutoff. Chinese multicenter research also recommends relying primarily on Part 1 (cutoff 7).',
        },
      ),
      band(
        7,
        13,
        'at-cutoff',
        { 'zh-CN': '达到界值', en: 'At or above cutoff' },
        {
          'zh-CN': '症状数达到界值，是否构成完整阳性还取决于症状是否同时出现及功能损害程度。',
          en: 'Symptoms endorsed meet the cutoff. This is the first of the three criteria; a full positive screen also depends on co-occurrence and functional impairment.',
        },
      ),
    ],
    verdict: [
      band(
        0,
        0,
        'screen-negative',
        { 'zh-CN': '筛查阴性', en: 'Negative screen' },
        {
          'zh-CN':
            '筛查结果为阴性。MDQ 敏感性偏低，阴性不能排除双相谱系障碍；若困扰持续，仍建议咨询专业人员。',
          en: 'A negative screen. The MDQ has limited sensitivity, so a negative result does not rule out bipolar spectrum disorder; seek professional advice if difficulties persist.',
        },
      ),
      band(
        1,
        1,
        'screen-positive',
        { 'zh-CN': '筛查阳性', en: 'Positive screen' },
        {
          'zh-CN': '筛查结果为阳性，提示可能为双相谱系障碍。建议尽快接受全面的临床评估。',
          en: 'A positive screen suggesting possible bipolar spectrum disorder. A comprehensive clinical evaluation is recommended.',
        },
      ),
    ],
  },
  note: {
    'zh-CN':
      '双相谱系障碍自评筛查工具（仅筛查、非诊断）。完整阳性需三部分同时满足；中文临床研究建议以症状数（界值 7）为主要依据。阳性应接受专业临床评估。',
    en: 'A self-screening tool for bipolar spectrum disorder (screening only, not diagnostic). A full positive screen requires all three parts; Chinese clinical research suggests relying primarily on Part 1 (symptom count, cutoff 7). A positive result warrants professional clinical evaluation.',
  },
};

export default mdq;
