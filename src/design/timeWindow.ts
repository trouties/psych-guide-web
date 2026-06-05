import type { Questionnaire, TimeWindowKey } from '@/types/questionnaire';

export type { TimeWindowKey };

/**
 * Scale response time window: declared by each scale's data file in the `timeWindow`
 * field; values must match the scale's authoritative original instructions
 * (per-scale verification table in timeWindow.test.ts).
 * Copy is carried by the `intro.window.*` i18n keys; trait scales (e.g. PSWQ) use
 * 'none' and have no time window.
 */
export function timeWindowKey(q: Questionnaire): TimeWindowKey {
  return q.timeWindow;
}

/** i18n key for the copy of a scale with a time window (callers must first exclude 'none': trait scales have no corresponding copy). */
export function timeWindowLabelKey(
  q: Questionnaire,
): `intro.window.${Exclude<TimeWindowKey, 'none'>}` {
  return `intro.window.${q.timeWindow as Exclude<TimeWindowKey, 'none'>}`;
}

/** Highlight phrases for each time window in the instructions (combined zh/en patterns; only the phrase matching the scale's declared window is used, so patterns do not conflict). */
const HIGHLIGHT_PATTERN: Record<Exclude<TimeWindowKey, 'none'>, RegExp> = {
  twoWeeks: /(?:过去|最近)?两周|(?:the\s+)?(?:last|past)\s+(?:2|two)\s+weeks/i,
  oneWeek:
    /(?:过去|最近)?(?:一周|一星期|七天)|(?:the\s+)?(?:last|past)\s+(?:week|(?:7|seven)\s+days)/i,
  severalDays: /(?:过去|最近)?几天|(?:the\s+)?past\s+several\s+days/i,
  oneMonth: /(?:过去|最近)?一个月|(?:the\s+)?(?:last|past)\s+month/i,
  // 4 weeks ≈ 30 days: K10 English original uses "past 30 days"; PHQ-15 uses "4 weeks" — both map to fourWeeks.
  fourWeeks: /(?:过去|最近)?四周|(?:the\s+)?(?:last|past)\s+(?:(?:4|four)\s+weeks|30\s+days)/i,
  threeMonths: /(?:过去|最近)?三个月|(?:the\s+)?(?:last|past)\s+(?:3|three)\s+months/i,
  sixMonths: /(?:过去|最近)?(?:6|六)\s*个月|(?:the\s+)?(?:last|past)\s+(?:6|six)\s+months/i,
  oneYear: /(?:过去|最近)?一年|(?:the\s+)?(?:last|past)\s+year/i,
};

export interface InstructionSegment {
  text: string;
  /** Whether this segment is the time-window phrase (UI uses this to apply the .howto-when highlight). */
  isWindow: boolean;
}

/**
 * Splits instruction text into segments by time-window phrase for inline highlighting
 * on the introduction page. Returns the whole text as a single unhighlighted segment
 * for trait scales ('none') or when no phrase is matched.
 */
export function splitInstructionsByWindow(
  q: Questionnaire,
  instructions: string,
): InstructionSegment[] {
  if (q.timeWindow === 'none') return [{ text: instructions, isWindow: false }];
  const match = instructions.match(HIGHLIGHT_PATTERN[q.timeWindow]);
  if (!match || match.index === undefined) return [{ text: instructions, isWindow: false }];
  return [
    { text: instructions.slice(0, match.index), isWindow: false },
    { text: match[0], isWindow: true },
    { text: instructions.slice(match.index + match[0].length), isWindow: false },
  ].filter((seg) => seg.text.length > 0);
}
