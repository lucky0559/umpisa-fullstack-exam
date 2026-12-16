import { render, screen, within } from '@testing-library/react';
import { detail } from '@/test-utils/fixtures';
import { StatusTimeline } from './status-timeline';

describe('StatusTimeline', () => {
  it('lists the filed entry and each step with status text and comment', () => {
    render(<StatusTimeline request={detail()} />);
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent('Filed by Ana Reyes');
    expect(items[1]).toHaveTextContent('Level 1');
    expect(items[1]).toHaveTextContent('Juan Dela Cruz');
    expect(within(items[1]).getByText('Approved')).toBeInTheDocument();
    expect(items[1]).toHaveTextContent('Looks fine');
    expect(within(items[2]).getByText('Pending')).toBeInTheDocument();
  });

  it('adds a final Cancelled entry when the request was cancelled', () => {
    render(
      <StatusTimeline
        request={detail({
          status: 'CANCELLED',
          decidedAt: '2026-12-17T01:00:00.000Z',
          steps: detail().steps.map((s) => ({ ...s, status: 'SKIPPED' as const })),
        })}
      />,
    );
    const items = screen.getAllByRole('listitem');
    expect(items[items.length - 1]).toHaveTextContent('Cancelled');
  });
});
