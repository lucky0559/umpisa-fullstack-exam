import { render, screen } from '@testing-library/react';
import { act } from 'react';
import { useAuthStore } from '@/features/auth/auth-store';
import { SidebarNav } from './sidebar-nav';

jest.mock('next/navigation', () => ({ usePathname: () => '/requests' }));

const as = (role: 'EMPLOYEE' | 'APPROVER' | 'ADMIN') =>
  act(() =>
    useAuthStore
      .getState()
      .setUser({ id: 'u', email: 'a@pirma.ph', name: 'A', role, department: 'D' }),
  );

describe('SidebarNav', () => {
  it('hides Approvals and Analytics for EMPLOYEE', () => {
    as('EMPLOYEE');
    render(<SidebarNav />);
    expect(screen.getByRole('link', { name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Approvals' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Analytics' })).not.toBeInTheDocument();
  });

  it('shows Approvals but not Analytics for APPROVER', () => {
    as('APPROVER');
    render(<SidebarNav />);
    expect(screen.getByRole('link', { name: 'Approvals' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Analytics' })).not.toBeInTheDocument();
  });

  it('shows both for ADMIN and marks the active item', () => {
    as('ADMIN');
    render(<SidebarNav />);
    expect(screen.getByRole('link', { name: 'Approvals' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Analytics' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'My Requests' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current');
  });

  it('does not mark My Requests active on /requests/new', () => {
    as('EMPLOYEE');
    jest.requireMock('next/navigation').usePathname = () => '/requests/new';
    render(<SidebarNav />);
    expect(screen.getByRole('link', { name: 'New Request' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'My Requests' })).not.toHaveAttribute('aria-current');
  });
});
