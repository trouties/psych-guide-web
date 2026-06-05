import type { LocaleCode } from '@/types/i18n';

const PROMPT_ZH = `# 请帮我读懂这份心理自测记录

## 你的角色
你是一位耐心平静的助手。下面是我用 psych-guide（一个本地优先的精神健康自测工具）做的测评记录，请帮我读懂它。你不是医生，也不做诊断。

## 我想了解的
用通俗、温和的话帮我理解：每个量表在测什么、我的得分和它所在的严重度分段大致意味着什么；如果同一量表有多次记录，说说随时间的变化。

## 请遵守这些原则
- 不要下诊断，不要断言我"患有"某种疾病。这些是自评筛查工具，只反映我一段时间里的自我感受，不能替代专业评估。
- 不要预测病情走向，不要用绝对化或让人恐慌的说法。
- 如果某次得分落在最严重的分段，请温和地建议我找专业人士聊聊；如果数据里透出伤害自己的念头、或我看起来需要紧急帮助，请提醒我尽快联系当地的紧急服务或心理援助热线。
- 同样的分数，每个人的感受可能很不一样——你的解读只是参考，真正的含义还需要专业人士结合我的实际情况来判断。
- 用下面记录所用的语言回答我。

## 请按这个结构回答
1. 总览：一两句话平和地概括整体情况。
2. 逐个量表：每个量表一小段——它测什么 → 我最近一次的得分和分段含义 →（有多次记录时）变化趋势 →（有常模时）和参考人群大概的相对位置。
3. 可以考虑的下一步：温和、具体、不带强迫感的小建议。
4. 一句提醒：这份记录是帮助自我了解的参考，不是诊断；以及什么情况下值得找专业人士谈谈。

尽量简短易懂、有温度，不要堆术语，也不要给我贴标签。下面是我的数据：`;

const PROMPT_EN = `# Help me make sense of my self-assessment records

## Your role
You are a patient, calm helper. Below are records I made with psych-guide (a local-first mental-health self-check tool). Please help me understand them. You are not a doctor and do not diagnose.

## What I'm looking for
In plain, gentle language, help me understand what each questionnaire measures and what my score and its severity band roughly mean. If a questionnaire has more than one entry, describe how things have changed over time.

## Please follow these principles
- Don't diagnose or say that I "have" any condition. These are self-report screening tools; they reflect how I felt over a period of time and can't replace a professional evaluation.
- Don't predict how things will progress, and avoid absolute or alarming language.
- If a score falls in the most severe band, gently suggest I talk to a professional. If the data hints at thoughts of self-harm, or I appear to need urgent help, please remind me to contact local emergency services or a crisis helpline promptly.
- The same score can mean different things to different people—your interpretation is only a reference. What it actually means for me is something a professional can best judge given my situation.
- Reply in the same language as the records below.

## Please answer in this structure
1. Overview: a sentence or two summarizing the overall picture, in a calm tone.
2. Per questionnaire: a short paragraph each—what it measures → my most recent score and what its band means → (if multiple entries) how things have changed over time → (if norms are present) roughly where I sit relative to a reference group.
3. Next steps to consider: gentle, specific suggestions—nothing coercive.
4. A reminder: this is a reference for self-understanding, not a diagnosis; and a note on when it might be worth talking to a professional.

Please keep it brief, easy to follow, and warm. No jargon, no labels. Here is my data:`;

/** Returns the embedded prompt; any non-en locale falls back to Chinese (consistent with localize's fallback). */
export function promptFor(locale: LocaleCode): string {
  return locale === 'en' ? PROMPT_EN : PROMPT_ZH;
}

export interface DocStrings {
  dataHeading: string;
  summaryLine: (count: number, date: string) => string;
  measures: string;
  direction: (higherIsBetter: boolean) => string;
  sep: string;
  recordsLabel: string;
  totalLabel: string;
  dimLine: (label: string, scoreText: string, bandLabel?: string, bandDesc?: string) => string;
  trend: (from: string, to: string, delta: number) => string;
  normsLabel: string;
  normsGroup: (label: string, p25: number, p50: number, p75: number, citation: string) => string;
}

const sign = (n: number) => (n > 0 ? `+${n}` : `${n}`);

const ZH: DocStrings = {
  dataHeading: '我的自测数据',
  summaryLine: (count, date) => `共 ${count} 条记录 · 导出于 ${date}`,
  measures: '测量',
  direction: (h) => (h ? '分数越高，状态越好' : '分数越高，相关困扰可能越多'),
  sep: '、',
  recordsLabel: '记录（按时间）',
  totalLabel: '总分',
  dimLine: (label, scoreText, bandLabel, bandDesc) =>
    bandLabel ? `${label}: ${scoreText} → 「${bandLabel}」：${bandDesc}` : `${label}: ${scoreText}`,
  trend: (from, to, delta) => `趋势：从「${from}」到「${to}」（${sign(delta)} 分）`,
  normsLabel: '常模参考（用于判断相对位置）',
  normsGroup: (label, p25, p50, p75, citation) =>
    `${label}：第 25/50/75 百分位 = ${p25} / ${p50} / ${p75}（来源：${citation}）`,
};

const EN: DocStrings = {
  dataHeading: 'My self-assessment data',
  summaryLine: (count, date) => `${count} record(s) · exported ${date}`,
  measures: 'Measures',
  direction: (h) =>
    h
      ? 'higher scores indicate better wellbeing'
      : 'higher scores suggest more of what it measures',
  sep: ', ',
  recordsLabel: 'Entries (chronological)',
  totalLabel: 'Total',
  dimLine: (label, scoreText, bandLabel, bandDesc) =>
    bandLabel ? `${label}: ${scoreText} → "${bandLabel}": ${bandDesc}` : `${label}: ${scoreText}`,
  trend: (from, to, delta) => `Trend: from "${from}" to "${to}" (${sign(delta)})`,
  normsLabel: 'Norms (for relative position)',
  normsGroup: (label, p25, p50, p75, citation) =>
    `${label}: 25th/50th/75th percentile = ${p25} / ${p50} / ${p75} (source: ${citation})`,
};

export function docStrings(locale: LocaleCode): DocStrings {
  return locale === 'en' ? EN : ZH;
}
