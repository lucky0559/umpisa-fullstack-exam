import { notificationHref } from './notifications';

describe('notificationHref', () => {
  it('routes approval-needed to the approvals detail', () => {
    expect(notificationHref({ type: 'APPROVAL_NEEDED', requestId: 'r1' })).toBe('/approvals/r1');
  });
  it('routes other types to the request detail', () => {
    expect(notificationHref({ type: 'REQUEST_APPROVED', requestId: 'r1' })).toBe('/requests/r1');
  });
  it('falls back to /notifications without a request id', () => {
    expect(notificationHref({ type: 'REQUEST_APPROVED', requestId: null })).toBe('/notifications');
  });
});
