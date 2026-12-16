import { render, screen } from '@testing-library/react';
import { detail } from '@/test-utils/fixtures';
import { RequestDetailView } from './request-detail-view';

describe('RequestDetailView', () => {
  it('renders the actions slot and the formatted ₱ amount', () => {
    render(<RequestDetailView request={detail()} actions={<button>Cancel request</button>} />);
    expect(screen.getByRole('heading', { name: /REQ-0042/ })).toBeInTheDocument();
    expect(screen.getByText('₱6,200.00')).toBeInTheDocument();
    expect(screen.getByText('Client dinner in BGC')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel request' })).toBeInTheDocument();
  });

  it('shows leave dates and working days for a leave request', () => {
    render(
      <RequestDetailView
        request={detail({
          type: 'LEAVE',
          title: 'Vacation leave · 4 days',
          leaveType: 'VACATION',
          startDate: '2026-12-21',
          endDate: '2026-12-24',
          days: 4,
          expenseCategory: null,
          amount: null,
        })}
      />,
    );
    expect(screen.getByText('4 working days')).toBeInTheDocument();
    expect(screen.getByText(/Dec 21, 2026/)).toBeInTheDocument();
  });
});
