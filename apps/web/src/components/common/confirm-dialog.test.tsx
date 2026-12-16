import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmDialog } from './confirm-dialog';

function setup(props: { isPending?: boolean } = {}) {
  const onConfirm = jest.fn();
  render(
    <ConfirmDialog
      trigger={<button>Cancel request</button>}
      title="Cancel this request?"
      description="Your approver will be notified."
      confirmLabel="Yes, cancel it"
      cancelLabel="Keep it"
      tone="destructive"
      onConfirm={onConfirm}
      {...props}
    />,
  );
  return onConfirm;
}

describe('ConfirmDialog', () => {
  it('calls onConfirm only after clicking confirm', async () => {
    const onConfirm = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel request' }));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByText('Your approver will be notified.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Yes, cancel it' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('does not confirm when the user backs out', async () => {
    const onConfirm = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel request' }));
    await userEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('disables confirm while pending', async () => {
    setup({ isPending: true });
    await userEvent.click(screen.getByRole('button', { name: 'Cancel request' }));
    expect(screen.getByRole('button', { name: /Yes, cancel it/ })).toBeDisabled();
  });
});
