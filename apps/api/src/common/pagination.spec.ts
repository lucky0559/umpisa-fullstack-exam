import { paginate, toSkipTake } from './pagination';

describe('pagination', () => {
  it('computes skip and take', () => {
    expect(toSkipTake({ page: 3, pageSize: 10 })).toEqual({ skip: 20, take: 10 });
  });
  it('wraps items with paging info', () => {
    expect(paginate(['a'], 11, { page: 2, pageSize: 10 })).toEqual({
      items: ['a'],
      page: 2,
      pageSize: 10,
      total: 11,
    });
  });
});
