import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ApiError } from '@/lib/api-client';
import * as approvalsApi from './api';
import { DecisionPanel } from './decision-panel';

const push = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
jest.mock('sonner', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock('./api');

const decide = approvalsApi.decide as jest.MockedFunction<typeof approvalsApi.decide>;

function renderPanel() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  render(
    <QueryClientProvider client={client}>
      <DecisionPanel requestId="r1" />
    </QueryClientProvider>,
  );
  return { invalidate };
}

beforeEach(() => {
  decide.mockReset();
  push.mockReset();
  jest.mocked(toast.error).mockReset();
  jest.mocked(toast.success).mockReset();
});

describe('DecisionPanel', () => {
  it('approve calls decide with { action: "APPROVE" } and trims an empty comment away', async () => {
    decide.mockResolvedValue({} as never);
    renderPanel();
    await userEvent.type(screen.getByLabelText('Comment'), '   ');
    await userEvent.click(screen.getByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(decide).toHaveBeenCalled());
    expect(decide.mock.calls[0].slice(0, 2)).toEqual(['r1', { action: 'APPROVE' }]);
    await waitFor(() => expect(push).toHaveBeenCalledWith('/approvals'));
    expect(toast.success).toHaveBeenCalled();
  });

  it('keeps a typed comment on approve', async () => {
    decide.mockResolvedValue({} as never);
    renderPanel();
    await userEvent.type(screen.getByLabelText('Comment'), ' Looks good ');
    await userEvent.click(screen.getByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(decide).toHaveBeenCalled());
    expect(decide.mock.calls[0][1]).toEqual({ action: 'APPROVE', comment: 'Looks good' });
  });

  it('reject without comment shows a validation error and does not call decide', async () => {
    renderPanel();
    await userEvent.click(screen.getByRole('button', { name: 'Reject' }));
    expect(await screen.findByText('Add a comment explaining the rejection')).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(decide).not.toHaveBeenCalled();
  });

  it('reject with comment calls decide only after confirming the dialog', async () => {
    decide.mockResolvedValue({} as never);
    renderPanel();
    await userEvent.type(screen.getByLabelText('Comment'), 'Over budget');
    await userEvent.click(screen.getByRole('button', { name: 'Reject' }));
    expect(decide).not.toHaveBeenCalled();
    await userEvent.click(await screen.findByRole('button', { name: 'Yes, reject' }));
    await waitFor(() => expect(decide).toHaveBeenCalled());
    expect(decide.mock.calls[0].slice(0, 2)).toEqual([
      'r1',
      { action: 'REJECT', comment: 'Over budget' },
    ]);
  });

  it('disables both buttons while pending', async () => {
    decide.mockReturnValue(new Promise(() => undefined));
    renderPanel();
    await userEvent.click(screen.getByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(screen.getByRole('button', { name: /approving/i })).toBeDisabled());
    expect(screen.getByRole('button', { name: 'Reject' })).toBeDisabled();
  });

  it('shows the already-processed message on 409 and refetches the detail', async () => {
    decide.mockRejectedValue(new ApiError('This request has already been processed', 409));
    const { invalidate } = renderPanel();
    await userEvent.click(screen.getByRole('button', { name: 'Approve' }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('This request was already processed'),
    );
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['requests', 'detail', 'r1'] });
    expect(push).not.toHaveBeenCalled();
  });
});
