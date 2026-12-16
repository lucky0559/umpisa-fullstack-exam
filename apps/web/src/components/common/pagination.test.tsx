import { fireEvent, render, screen } from '@testing-library/react';
import { Pagination } from './pagination';

describe('Pagination', () => {
  it('shows the page position and disables Prev on the first page', () => {
    render(<Pagination page={1} pageSize={10} total={45} onPageChange={jest.fn()} />);
    expect(screen.getByText('Page 1 of 5')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
  });

  it('disables Next on the last page and calls onPageChange', () => {
    const onPageChange = jest.fn();
    render(<Pagination page={5} pageSize={10} total={45} onPageChange={onPageChange} />);
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Previous page' }));
    expect(onPageChange).toHaveBeenCalledWith(4);
  });

  it('renders nothing when there is only one page', () => {
    const { container } = render(
      <Pagination page={1} pageSize={10} total={3} onPageChange={jest.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
