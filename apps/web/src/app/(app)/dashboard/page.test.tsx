import { render, screen } from '@testing-library/react';
import { act } from 'react';
import type { DashboardSummary, Role } from '@pirma/shared';
import { useAuthStore } from '@/features/auth/auth-store';
import { useDashboardSummary } from '@/features/dashboard/hooks';
import DashboardPage from './page';

jest.mock('@/features/dashboard/hooks');

const summary: DashboardSummary = {
  myPending: 2,
  myApproved: 6,
  myRejected: 1,
  awaitingMyAction: 3,
  recent: [],
};

function renderAs(role: Role) {
  act(() =>
    useAuthStore
      .getState()
      .setUser({
        id: 'u1',
        email: 'ana.reyes@pirma.ph',
        name: 'Ana Reyes',
        role,
        department: 'Eng',
      }),
  );
  jest.mocked(useDashboardSummary).mockReturnValue({
    data: summary,
    isPending: false,
    isError: false,
  } as never);
  render(<DashboardPage />);
}

describe('DashboardPage', () => {
  it('greets the user by first name', () => {
    renderAs('EMPLOYEE');
    expect(screen.getByRole('heading', { name: 'Magandang araw, Ana' })).toBeInTheDocument();
  });

  it('shows "Awaiting your action" only for APPROVER and ADMIN', () => {
    renderAs('EMPLOYEE');
    expect(screen.queryByText('Awaiting your action')).not.toBeInTheDocument();
    expect(screen.getByText('Pending')).toBeInTheDocument();
  });

  it.each<Role>(['APPROVER', 'ADMIN'])('shows the awaiting card for %s', (role) => {
    renderAs(role);
    expect(screen.getByText('Awaiting your action')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Awaiting your action/ })).toHaveAttribute(
      'href',
      '/approvals',
    );
  });

  it('links the status cards to filtered request lists', () => {
    renderAs('EMPLOYEE');
    expect(screen.getByRole('link', { name: /Pending/ })).toHaveAttribute(
      'href',
      '/requests?status=PENDING',
    );
  });

  it('shows an empty state when there are no recent requests', () => {
    renderAs('EMPLOYEE');
    expect(screen.getByText('No requests yet')).toBeInTheDocument();
  });
});
