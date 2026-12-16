import { render, screen } from '@testing-library/react';
import { DataTable, type Column } from './data-table';

interface Row {
  id: string;
  name: string;
}
const columns: Column<Row>[] = [
  { id: 'name', header: 'Name', cell: (r) => r.name },
  { id: 'id', header: 'Id', cell: (r) => r.id },
];
const base = {
  columns,
  getRowKey: (r: Row) => r.id,
  emptyState: <p>Nothing here</p>,
};

describe('DataTable', () => {
  it('shows 5 skeleton rows while loading', () => {
    const { container } = render(<DataTable {...base} data={undefined} isLoading />);
    expect(container.querySelectorAll('tbody tr')).toHaveLength(5);
    expect(screen.queryByText('Nothing here')).not.toBeInTheDocument();
  });

  it('shows the empty state for an empty list', () => {
    render(<DataTable {...base} data={[]} isLoading={false} />);
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
  });

  it('renders rows with a keyboard-reachable link in the first cell', () => {
    render(
      <DataTable
        {...base}
        data={[{ id: 'r1', name: 'Vacation leave' }]}
        isLoading={false}
        getRowHref={(r) => `/requests/${r.id}`}
      />,
    );
    expect(screen.getByRole('link', { name: 'Vacation leave' })).toHaveAttribute(
      'href',
      '/requests/r1',
    );
    expect(screen.getByRole('columnheader', { name: 'Name' })).toBeInTheDocument();
  });

  it('renders plain text cells without getRowHref', () => {
    render(<DataTable {...base} data={[{ id: 'r1', name: 'Plain' }]} isLoading={false} />);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText('Plain')).toBeInTheDocument();
  });
});
