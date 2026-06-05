import { describe, expect, it } from 'vitest';
import { questionnaires } from '@/data/registry';
import { splitInstructionsByWindow } from '@/design/timeWindow';
import enCommon from '@/locales/en/common.json';
import zhCNCommon from '@/locales/zh-CN/common.json';
import type { TimeWindowKey } from '@/types/questionnaire';

/**
 * Authoritative time-window verification table for live scales (verified verbatim from
 * official PDFs / open-access papers on 2026-06-01):
 * - PHQ-9 / GAD-7:  "Over the last 2 weeks" (phqscreeners.com official PDF)
 * - DASS-21:        "over the past week" (UNSW official PDF)
 * - CES-D:          "during the past week" (Radloff 1977, NIDA copy)
 * - CORE-10:        "Over the last week" (CORE System Trust official PDF)
 * - GDS-15:         "over the past week" (Stanford / Yesavage official page)
 * - R-GPTS:         "over the last month" (Freeman et al. 2021 open-access full text)
 * - PSWQ:           trait scale, no time window (asks "how typical of you")
 * - PSS-10:         "during the last month" (Cohen official instructions, verified via PhenX/OpenScales)
 * - PHQ-15:         "During the last 4 weeks" (phqscreeners official PDF / OpenScales OSD)
 * - WHO-5:          "over the last two weeks" (WHO official form / OpenScales OSD)
 * - AUDIT:          "during the past year" (WHO AUDIT manual)
 * - PCL-5:          "in the past month" (VA National Center for PTSD / OpenScales OSD)
 * - SCARED:         "for the last 3 months" (Birmaher official self-report / PhenX)
 * - K10:            "over the past 30 days / 4 weeks" (Kessler 2002; Zhou Chengchao 2008 Chinese version "past 4 weeks")
 */
const AUTHORITATIVE: Record<string, TimeWindowKey> = {
  'phq-9': 'twoWeeks',
  'gad-7': 'twoWeeks',
  'dass-21': 'oneWeek',
  'ces-d': 'oneWeek',
  'core-10': 'oneWeek',
  'gds-15': 'oneWeek',
  'r-gpts': 'oneMonth',
  pswq: 'none',
  mdq: 'none',
  'pss-10': 'oneMonth',
  'phq-15': 'fourWeeks',
  'who-5': 'twoWeeks',
  audit: 'oneYear',
  'pcl-5': 'oneMonth',
  scared: 'threeMonths',
  k10: 'fourWeeks',
};

/** Expected phrases for each time window in zh / en instruction text (prevents data from drifting out of sync with declarations). */
const PHRASE: Record<Exclude<TimeWindowKey, 'none'>, { zh: RegExp; en: RegExp }> = {
  twoWeeks: { zh: /两周/, en: /(?:2|two) weeks/i },
  oneWeek: { zh: /一周|一星期|七天/, en: /(past|last) (?:week|(?:7|seven) days)/i },
  severalDays: { zh: /几天/, en: /several days/i },
  oneMonth: { zh: /一个月/, en: /(past|last) month/i },
  fourWeeks: { zh: /四周/, en: /(past|last) (?:(?:4|four) weeks|30 days)/i },
  threeMonths: { zh: /三个月/, en: /(past|last) (?:3|three) months/i },
  sixMonths: { zh: /(?:6|六)\s*个月/, en: /(past|last) (?:6|six) months/i },
  oneYear: { zh: /一年/, en: /(past|last) year/i },
};
const ANY_WINDOW_ZH = /两周|一周|一星期|七天|几天|一个月|四周|三个月|(?:6|六)\s*个月|一年/;

describe('timeWindow(authoritative time-window verification)', () => {
  it('verification table covers all and only live scales (new scales must confirm authoritative time window before registering here)', () => {
    expect(questionnaires.map((q) => q.id).sort()).toEqual(Object.keys(AUTHORITATIVE).sort());
  });

  it("each scale's declared timeWindow matches the authoritative verification table", () => {
    for (const q of questionnaires) {
      expect(q.timeWindow, q.id).toBe(AUTHORITATIVE[q.id]);
    }
  });

  it('instruction text is consistent with the declared time window (both zh and en)', () => {
    for (const q of questionnaires) {
      const zh = q.instructions['zh-CN'] ?? '';
      const en = q.instructions.en ?? '';
      if (q.timeWindow === 'none') {
        expect(
          zh,
          `${q.id} is a trait scale; zh instructions should not contain a time window`,
        ).not.toMatch(ANY_WINDOW_ZH);
        continue;
      }
      const phrase = PHRASE[q.timeWindow];
      expect(zh, `${q.id} zh instructions should contain time window phrase`).toMatch(phrase.zh);
      expect(en, `${q.id} en instructions should contain time window phrase`).toMatch(phrase.en);
    }
  });
});

describe('splitInstructionsByWindow(inline time-window highlight splitting)', () => {
  it('zh and en instructions for time-windowed scales each yield exactly one highlighted segment, and segments concatenate back to the original text', () => {
    for (const q of questionnaires) {
      if (q.timeWindow === 'none') continue;
      for (const localeText of [q.instructions['zh-CN'] ?? '', q.instructions.en ?? '']) {
        const segments = splitInstructionsByWindow(q, localeText);
        expect(
          segments.filter((s) => s.isWindow),
          `${q.id} instructions should yield one time-window highlight segment: ${localeText}`,
        ).toHaveLength(1);
        expect(segments.map((s) => s.text).join('')).toBe(localeText);
      }
    }
  });

  it('trait scales (no time window) return the whole text unchanged without highlighting', () => {
    for (const q of questionnaires) {
      if (q.timeWindow !== 'none') continue;
      const zh = q.instructions['zh-CN'] ?? '';
      expect(splitInstructionsByWindow(q, zh)).toEqual([{ text: zh, isWindow: false }]);
    }
  });
});

describe('intro.window i18n copy completeness (prevents missing copy when new scales / time windows are added)', () => {
  it("each scale's declared time window has intro.window.* copy in both zh-CN and en locales", () => {
    const locales: Record<string, Record<string, string>> = {
      'zh-CN': zhCNCommon.intro.window,
      en: enCommon.intro.window,
    };
    for (const q of questionnaires) {
      if (q.timeWindow === 'none') continue;
      for (const [code, windows] of Object.entries(locales)) {
        expect(windows[q.timeWindow], `${code} missing intro.window.${q.timeWindow}`).toBeTruthy();
      }
    }
  });
});
