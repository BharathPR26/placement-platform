import { paginationQuery, idParam } from '../src/validators/common.js';

describe('paginationQuery (SDD 12.1)', () => {
  test('defaults to page 1 and page_size 20', () => {
    expect(paginationQuery.parse({})).toEqual({ page: 1, page_size: 20 });
  });

  test('coerces query-string values', () => {
    expect(paginationQuery.parse({ page: '2', page_size: '50' })).toEqual({ page: 2, page_size: 50 });
  });

  test('accepts the maximum page_size of 100 and rejects 101', () => {
    expect(paginationQuery.parse({ page_size: '100' }).page_size).toBe(100);
    expect(paginationQuery.safeParse({ page_size: '101' }).success).toBe(false);
  });

  test('rejects page 0, negatives and non-integers', () => {
    expect(paginationQuery.safeParse({ page: '0' }).success).toBe(false);
    expect(paginationQuery.safeParse({ page: '-1' }).success).toBe(false);
    expect(paginationQuery.safeParse({ page: '1.5' }).success).toBe(false);
    expect(paginationQuery.safeParse({ page_size: '0' }).success).toBe(false);
  });
});

describe('idParam', () => {
  test('accepts a UUID and rejects anything else', () => {
    expect(idParam.safeParse({ id: '3f2b8a0e-6c1d-4e55-9a77-0d1f2c3b4a5e' }).success).toBe(true);
    expect(idParam.safeParse({ id: '123' }).success).toBe(false);
    expect(idParam.safeParse({}).success).toBe(false);
  });
});
