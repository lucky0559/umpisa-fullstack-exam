import { render, screen } from '@testing-library/react';
import { REQUEST_STATUSES, STEP_STATUSES } from '@pirma/shared';
import { StatusBadge } from './status-badge';

const LABELS: Record<string, string> = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
  WAITING: 'Waiting',
  SKIPPED: 'Skipped',
};

describe('StatusBadge', () => {
  it.each([...new Set([...REQUEST_STATUSES, ...STEP_STATUSES])])(
    'renders readable text for %s',
    (status) => {
      render(<StatusBadge status={status} />);
      expect(screen.getByText(LABELS[status])).toBeInTheDocument();
    },
  );
});
