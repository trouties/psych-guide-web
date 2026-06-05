import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import '@/i18n';
import { getQuestionnaire } from '@/data/registry';
import i18n from '@/i18n';
import PrintReport from '@/report/PrintReport';
import { buildReportModel } from '@/report/report-model';

const NOW = '2026-06-02T14:31:00.000Z';
function modelFor(id: string, perItem: number, opts = { includeItems: true, includeTrend: true }) {
  const q = getQuestionnaire(id)!;
  const answers: Record<string, number> = {};
  q.items.forEach((it) => {
    answers[it.id] = perItem;
  });
  return { q, model: buildReportModel(q, [], { answers, completedAt: NOW }, 'zh-CN', opts, NOW) };
}

describe('PrintReport', () => {
  it('renders header, score area, and disclaimer; root node has no hard-coded theme/cvd/cues (all inherited from <html>)', () => {
    const { q, model } = modelFor('phq-9', 1);
    const { container } = render(<PrintReport q={q} model={model} />);
    const paper = container.querySelector('.report-paper');
    // On-screen display follows the global theme (including dark) and both accessibility toggles;
    // none of the three attributes are hard-coded here. The export path (image-card / print handling)
    // temporarily forces light-theme — that responsibility lives outside the component.
    expect(paper?.getAttribute('data-theme')).toBeNull();
    expect(paper?.getAttribute('data-cvd')).toBeNull();
    expect(paper?.getAttribute('data-cues')).toBeNull();
    expect(screen.getByText('PHQ-9')).toBeInTheDocument();
    expect(screen.getByText(i18n.t('report.disclaimer'))).toBeInTheDocument();
  });

  it('includeItems=false → item detail section is not rendered', () => {
    const { q, model } = modelFor('phq-9', 1, { includeItems: false, includeTrend: false });
    render(<PrintReport q={q} model={model} />);
    expect(screen.queryByText(i18n.t('report.items'))).not.toBeInTheDocument();
  });

  it('item detail question numbers use sans tabular (ds-num) not mono', () => {
    const { q, model } = modelFor('phq-9', 1);
    const { container } = render(<PrintReport q={q} model={model} />);
    // Item numbers are ordinal/count values → design system mandates Plex Sans tabular (.ds-num); mono is reserved for scale codes/dates/citations.
    const no = container.querySelector('.report-items .item .no');
    expect(no).toBeTruthy();
    expect(no?.classList.contains('ds-num')).toBe(true);
    expect(no?.classList.contains('mono')).toBe(false);
  });

  it('report disclaimer is always the neutral "not a diagnosis" sentence; severe results do not escalate the tone', () => {
    const { q, model } = modelFor('phq-9', 3);
    render(<PrintReport q={q} model={model} />);
    expect(screen.getByText(i18n.t('report.disclaimer'))).toBeInTheDocument();
    expect(screen.queryByText(i18n.t('disclaimer.urgentText'))).not.toBeInTheDocument();
  });
});
