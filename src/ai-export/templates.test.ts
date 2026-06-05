import { describe, expect, it } from 'vitest';
import { docStrings, promptFor } from '@/ai-export/templates';

describe('promptFor embedded prompt', () => {
  it('Chinese prompt contains safety sentences and four-section structure', () => {
    const p = promptFor('zh-CN');
    expect(p).toContain('## 你的角色');
    expect(p).toContain('不要下诊断');
    expect(p).toContain('心理援助热线'); // crisis guidance
    expect(p).toContain('用下面记录所用的语言回答我');
    // all four output-structure section numbers present
    for (const n of ['1.', '2.', '3.', '4.']) expect(p).toContain(n);
  });

  it('English prompt contains safety sentences', () => {
    const p = promptFor('en');
    expect(p).toMatch(/diagnose/i);
    expect(p).toContain('crisis helpline');
    expect(p).toContain('## Your role');
  });

  it('unknown locale falls back to Chinese', () => {
    expect(promptFor('ja')).toBe(promptFor('zh-CN'));
  });
});

describe('docStrings summary vocabulary', () => {
  it('both locales provide key structural words and direction copy', () => {
    const zh = docStrings('zh-CN');
    expect(zh.measures).toBe('测量');
    expect(zh.direction(false)).toContain('越高');
    expect(zh.direction(true)).toContain('状态越好');
    expect(zh.trend('低', '高', 2)).toContain('+2');

    const en = docStrings('en');
    expect(en.measures).toBe('Measures');
    expect(en.direction(true)).toMatch(/wellbeing|better/i);
  });
});
