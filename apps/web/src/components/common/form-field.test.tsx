import { render, screen } from '@testing-library/react';
import { Input } from '@/components/ui/input';
import { FormField } from './form-field';

describe('FormField', () => {
  it('links error text via aria-describedby and marks the input invalid', () => {
    render(
      <FormField label="Amount" htmlFor="amount" error="Enter an amount like 1250.50">
        <Input />
      </FormField>,
    );
    const input = screen.getByLabelText('Amount');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    const error = screen.getByText('Enter an amount like 1250.50');
    expect(input).toHaveAttribute('aria-describedby', error.id);
  });

  it('links the hint when there is no error', () => {
    render(
      <FormField label="Reason" htmlFor="reason" hint="At least 5 characters">
        <Input />
      </FormField>,
    );
    const input = screen.getByLabelText('Reason');
    expect(input).not.toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', screen.getByText('At least 5 characters').id);
  });
});
