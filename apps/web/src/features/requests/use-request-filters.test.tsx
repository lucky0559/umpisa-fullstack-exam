import { act, renderHook } from '@testing-library/react';
import { useRequestFilters } from './use-request-filters';

const replace = jest.fn();
let search = '';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => new URLSearchParams(search),
  usePathname: () => '/requests',
}));

beforeEach(() => {
  replace.mockReset();
  search = '';
});

describe('useRequestFilters', () => {
  it('ignores invalid status and keeps a valid page', () => {
    search = 'status=BOGUS&page=3';
    const { result } = renderHook(() => useRequestFilters());
    expect(result.current.filters).toEqual({ status: undefined, type: undefined, page: 3 });
  });

  it('falls back to page 1 for junk page values', () => {
    search = 'page=-2';
    expect(renderHook(() => useRequestFilters()).result.current.filters.page).toBe(1);
    search = 'page=abc';
    expect(renderHook(() => useRequestFilters()).result.current.filters.page).toBe(1);
  });

  it('resets page and drops invalid values when a filter changes', () => {
    search = 'status=BOGUS&page=3';
    const { result } = renderHook(() => useRequestFilters());
    act(() => result.current.setFilters({ type: 'LEAVE' }));
    expect(replace).toHaveBeenCalledWith('?type=LEAVE');
  });

  it('keeps filters when only the page changes', () => {
    search = 'status=PENDING';
    const { result } = renderHook(() => useRequestFilters());
    act(() => result.current.setFilters({ page: 2 }));
    expect(replace).toHaveBeenCalledWith('?status=PENDING&page=2');
  });

  it('clears a filter and navigates to the bare path', () => {
    search = 'status=PENDING';
    const { result } = renderHook(() => useRequestFilters());
    act(() => result.current.setFilters({ status: undefined }));
    expect(replace).toHaveBeenCalledWith('/requests');
  });
});
