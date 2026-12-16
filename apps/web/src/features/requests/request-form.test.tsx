import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RequestForm } from './request-form';

function setup(props: Partial<React.ComponentProps<typeof RequestForm>> = {}) {
  const onSubmit = jest.fn();
  render(<RequestForm onSubmit={onSubmit} isSubmitting={false} {...props} />);
  return onSubmit;
}

const pickExpense = () => userEvent.click(screen.getByRole('button', { name: 'Expense' }));
const submit = () => userEvent.click(screen.getByRole('button', { name: /submit request/i }));

describe('RequestForm', () => {
  it('shows leave fields by default and the amount field after choosing Expense', async () => {
    setup();
    expect(screen.getByLabelText('Start date')).toBeInTheDocument();
    expect(screen.queryByLabelText('Amount')).not.toBeInTheDocument();
    await pickExpense();
    expect(screen.getByLabelText('Amount')).toBeInTheDocument();
    expect(screen.queryByLabelText('Start date')).not.toBeInTheDocument();
  });

  it('blocks amount "12.345" with an amount error and does not call onSubmit', async () => {
    const onSubmit = setup();
    await pickExpense();
    await userEvent.type(screen.getByLabelText('Amount'), '12.345');
    await userEvent.type(screen.getByLabelText('Reason'), 'Team lunch at Makati');
    await submit();
    expect(await screen.findByText('Enter an amount like 1250.50')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows "End date must be on or after start date"', async () => {
    const onSubmit = setup();
    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2026-12-24' } });
    fireEvent.change(screen.getByLabelText('End date'), { target: { value: '2026-12-23' } });
    await userEvent.type(screen.getByLabelText('Reason'), 'Family trip to Tagaytay');
    await submit();
    expect(await screen.findByText('End date must be on or after start date')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('previews the working days of a leave', async () => {
    setup();
    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2026-12-21' } });
    fireEvent.change(screen.getByLabelText('End date'), { target: { value: '2026-12-24' } });
    expect(await screen.findByText('4 working days')).toBeInTheDocument();
    expect(screen.getByText(/Approval path:/)).toHaveTextContent('Manager → HR/Finance');
  });

  it('previews "Manager → HR/Finance" for ₱5,000.01 and "Manager" for ₱5,000.00', async () => {
    setup();
    await pickExpense();
    await userEvent.type(screen.getByLabelText('Amount'), '5000.01');
    expect(screen.getByText(/Approval path:/)).toHaveTextContent('Manager → HR/Finance');
    await userEvent.clear(screen.getByLabelText('Amount'));
    await userEvent.type(screen.getByLabelText('Amount'), '5000.00');
    expect(screen.getByText(/Approval path:/)).toHaveTextContent(/^Approval path: Manager$/);
  });

  it('submits normalized expense payload', async () => {
    const onSubmit = setup();
    await pickExpense();
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'MEALS');
    await userEvent.type(screen.getByLabelText('Amount'), '1250.5');
    await userEvent.type(screen.getByLabelText('Reason'), '  Team lunch at Makati ');
    await submit();
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit).toHaveBeenCalledWith({
      type: 'EXPENSE',
      expenseCategory: 'MEALS',
      amount: '1250.50',
      reason: 'Team lunch at Makati',
    });
  });

  it('shows server field errors next to the field', async () => {
    setup({ serverErrors: [{ path: 'reason', message: 'Reason looks like spam' }] });
    expect(screen.getByText('Reason looks like spam')).toBeInTheDocument();
  });

  it('disables submit while submitting', () => {
    setup({ isSubmitting: true });
    expect(screen.getByRole('button', { name: /submitting/i })).toBeDisabled();
  });
});
