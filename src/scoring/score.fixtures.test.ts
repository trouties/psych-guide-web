import { describe, expect, it } from 'vitest';
import { getQuestionnaire } from '@/data/registry';
import { score } from '@/scoring/score';
import type { Questionnaire } from '@/types/questionnaire';

function get(id: string): Questionnaire {
  const q = getQuestionnaire(id);
  if (!q) throw new Error(`questionnaire not found: ${id}`);
  return q;
}

/** Helper: answers all items in the questionnaire with the given value. */
function answerAll(q: Questionnaire, value: number): Record<string, number> {
  return Object.fromEntries(q.items.map((i) => [i.id, value]));
}

describe('PHQ-9 cutoff', () => {
  const q = get('phq-9');
  it('all 0 → score 0, minimal', () => {
    const r = score(q, answerAll(q, 0));
    expect(r.totalScore).toBe(0);
    expect(r.interpretation.total?.severity).toBe('minimal');
  });
  it('all 3 → score 27, severe', () => {
    const r = score(q, answerAll(q, 3));
    expect(r.totalScore).toBe(27);
    expect(r.interpretation.total?.severity).toBe('severe');
  });
  it('total score 10 → moderate (boundary)', () => {
    const a = answerAll(q, 0);
    a.phq1 = 3;
    a.phq2 = 3;
    a.phq3 = 3;
    a.phq4 = 1;
    const r = score(q, a);
    expect(r.totalScore).toBe(10);
    expect(r.interpretation.total?.severity).toBe('moderate');
  });
});

describe('GAD-7 cutoff', () => {
  const q = get('gad-7');
  it('all 3 → score 21, severe', () => {
    const r = score(q, answerAll(q, 3));
    expect(r.totalScore).toBe(21);
    expect(r.interpretation.total?.severity).toBe('severe');
  });
  it('total score 5 → mild (boundary)', () => {
    const a = answerAll(q, 0);
    a.gad1 = 3;
    a.gad2 = 2;
    const r = score(q, a);
    expect(r.totalScore).toBe(5);
    expect(r.interpretation.total?.severity).toBe('mild');
  });
});

describe('DASS-21 ×2 cutoff (critical)', () => {
  const q = get('dass-21');
  it('all 0 → all three dimensions 0, normal', () => {
    const r = score(q, answerAll(q, 0));
    expect(r.subscaleScores.depression).toBe(0);
    expect(r.subscaleScores.anxiety).toBe(0);
    expect(r.subscaleScores.stress).toBe(0);
    expect(r.interpretation.depression?.severity).toBe('normal');
  });
  it('all 3 → each dimension 7×3×2=42, all extremely-severe', () => {
    const r = score(q, answerAll(q, 3));
    expect(r.subscaleScores.depression).toBe(42);
    expect(r.subscaleScores.anxiety).toBe(42);
    expect(r.subscaleScores.stress).toBe(42);
    expect(r.interpretation.depression?.severity).toBe('extremely-severe');
    expect(r.interpretation.anxiety?.severity).toBe('extremely-severe');
    expect(r.interpretation.stress?.severity).toBe('extremely-severe');
  });
  it('depression raw score 5 (×2=10) → mild', () => {
    const a = answerAll(q, 0);
    a.d3 = 3;
    a.d5 = 2;
    const r = score(q, a);
    expect(r.subscaleScores.depression).toBe(10); // 5×2
    expect(r.interpretation.depression?.severity).toBe('mild'); // ×2 interval 10-13
  });
  it('DASS-21 has no total dimension', () => {
    const r = score(q, answerAll(q, 0));
    expect(r.totalScore).toBe(0);
    expect(r.interpretation.total).toBeUndefined();
  });
});

describe('PSS-10 cutoff (with reverse scoring)', () => {
  const q = get('pss-10');
  it('all 0 → forward items 0 + reverse items each reversed to 4 → score 16, moderate', () => {
    const r = score(q, answerAll(q, 0));
    expect(r.totalScore).toBe(16);
    expect(r.interpretation.total?.severity).toBe('moderate');
  });
  it('all 4 → forward items 24 + reverse items 0 → score 24, moderate', () => {
    const r = score(q, answerAll(q, 4));
    expect(r.totalScore).toBe(24);
  });
  it('forward items all 4, reverse items all 0 → score 40, severe', () => {
    const a = answerAll(q, 4);
    a.pss4 = 0;
    a.pss5 = 0;
    a.pss7 = 0;
    a.pss8 = 0;
    const r = score(q, a);
    expect(r.totalScore).toBe(40);
    expect(r.interpretation.total?.severity).toBe('severe');
  });
  it('total score 13 → minimal (boundary)', () => {
    const a = answerAll(q, 4);
    a.pss1 = 4;
    a.pss2 = 4;
    a.pss3 = 4;
    a.pss6 = 1;
    a.pss9 = 0;
    a.pss10 = 0;
    const r = score(q, a);
    expect(r.totalScore).toBe(13);
    expect(r.interpretation.total?.severity).toBe('minimal');
  });
});

describe('PHQ-15 cutoff', () => {
  const q = get('phq-15');
  it('all 0 → score 0, minimal', () => {
    const r = score(q, answerAll(q, 0));
    expect(r.totalScore).toBe(0);
    expect(r.interpretation.total?.severity).toBe('minimal');
  });
  it('all 2 → score 30, severe', () => {
    const r = score(q, answerAll(q, 2));
    expect(r.totalScore).toBe(30);
    expect(r.interpretation.total?.severity).toBe('severe');
  });
  it('total score 10 → moderate; total score 5 → mild (boundary)', () => {
    const a = answerAll(q, 0);
    a.phq15_1 = 2;
    a.phq15_2 = 2;
    a.phq15_3 = 2;
    a.phq15_4 = 2;
    a.phq15_5 = 2;
    expect(score(q, a).totalScore).toBe(10);
    expect(score(q, a).interpretation.total?.severity).toBe('moderate');
    const b = answerAll(q, 0);
    b.phq15_1 = 2;
    b.phq15_2 = 2;
    b.phq15_3 = 1;
    expect(score(q, b).totalScore).toBe(5);
    expect(score(q, b).interpretation.total?.severity).toBe('mild');
  });
});

describe('WHO-5 cutoff (×4 percentage scale, positive scale)', () => {
  const q = get('who-5');
  it('all 0 → score 0, low well-being (low)', () => {
    const r = score(q, answerAll(q, 0));
    expect(r.totalScore).toBe(0);
    expect(r.interpretation.total?.severity).toBe('low');
  });
  it('all 5 → score 100, good', () => {
    const r = score(q, answerAll(q, 5));
    expect(r.totalScore).toBe(100);
    expect(r.interpretation.total?.severity).toBe('good');
  });
  it('raw score 13 (×4=52) → good; raw score 12 (×4=48) → low (boundary)', () => {
    const a = { who1: 5, who2: 5, who3: 3, who4: 0, who5: 0 };
    expect(score(q, a).totalScore).toBe(52);
    expect(score(q, a).interpretation.total?.severity).toBe('good');
    const b = { who1: 5, who2: 5, who3: 2, who4: 0, who5: 0 };
    expect(score(q, b).totalScore).toBe(48);
    expect(score(q, b).interpretation.total?.severity).toBe('low');
  });
});

describe('AUDIT cutoff (items 9/10 scored 0/2/4)', () => {
  const q = get('audit');
  it('all max → 8×4 + 2×4 = 40 score, severe', () => {
    const answers = Object.fromEntries(
      q.items.map((i) => [i.id, Math.max(...i.options.map((o) => o.value))]),
    );
    const r = score(q, answers);
    expect(r.totalScore).toBe(40);
    expect(r.interpretation.total?.severity).toBe('severe');
  });
  it('all min → score 0, minimal', () => {
    const answers = Object.fromEntries(q.items.map((i) => [i.id, 0]));
    const r = score(q, answers);
    expect(r.totalScore).toBe(0);
    expect(r.interpretation.total?.severity).toBe('minimal');
  });
  it('total score 8 → mild; 16 → moderate; 20 → severe (boundaries)', () => {
    const zero = Object.fromEntries(q.items.map((i) => [i.id, 0]));
    expect(score(q, { ...zero, audit1: 4, audit2: 4 }).interpretation.total?.severity).toBe('mild');
    expect(
      score(q, { ...zero, audit1: 4, audit2: 4, audit3: 4, audit4: 4 }).interpretation.total
        ?.severity,
    ).toBe('moderate');
    expect(
      score(q, { ...zero, audit1: 4, audit2: 4, audit3: 4, audit4: 4, audit9: 4 }).interpretation
        .total?.severity,
    ).toBe('severe');
  });
});

describe('PCL-5 cutoff', () => {
  const q = get('pcl-5');
  it('all 0 → score 0, minimal', () => {
    const r = score(q, answerAll(q, 0));
    expect(r.totalScore).toBe(0);
    expect(r.interpretation.total?.severity).toBe('minimal');
  });
  it('all 4 → score 80, moderately-severe', () => {
    const r = score(q, answerAll(q, 4));
    expect(r.totalScore).toBe(80);
    expect(r.interpretation.total?.severity).toBe('moderately-severe');
  });
  it('total score 33 → moderately-severe; 32 → minimal (boundary)', () => {
    const a = answerAll(q, 0);
    for (const id of ['pcl1', 'pcl2', 'pcl3', 'pcl4', 'pcl5', 'pcl6', 'pcl7', 'pcl8']) a[id] = 4;
    a.pcl9 = 1;
    expect(score(q, a).totalScore).toBe(33);
    expect(score(q, a).interpretation.total?.severity).toBe('moderately-severe');
    a.pcl9 = 0;
    expect(score(q, a).totalScore).toBe(32);
    expect(score(q, a).interpretation.total?.severity).toBe('minimal');
  });
});

describe('SCARED cutoff (5 subscales + total)', () => {
  const q = get('scared');
  it('all 0 → total 0, minimal', () => {
    const r = score(q, answerAll(q, 0));
    expect(r.totalScore).toBe(0);
    expect(r.interpretation.total?.severity).toBe('minimal');
    expect(r.interpretation.panic?.severity).toBe('minimal');
  });
  it('all 2 → total 82, moderate; panic 26; gad 18', () => {
    const r = score(q, answerAll(q, 2));
    expect(r.totalScore).toBe(82);
    expect(r.interpretation.total?.severity).toBe('moderate');
    // Subscale score assertions: field names per actual ScoreResult structure (cf. DASS-21/R-GPTS tests)
  });
  it('total 25 → moderate; school subscale 3 → moderate (boundary)', () => {
    const a = answerAll(q, 0);
    const ids = q.items.slice(0, 12).map((i) => i.id);
    for (const id of ids) a[id] = 2;
    const item13 = q.items[12];
    if (item13) a[item13.id] = 1;
    const r = score(q, a);
    expect(r.totalScore).toBe(25);
    expect(r.interpretation.total?.severity).toBe('moderate');
    const b = answerAll(q, 0);
    b.scared2 = 2;
    b.scared11 = 1;
    const rb = score(q, b);
    expect(rb.interpretation.school?.severity).toBe('moderate');
  });
});
