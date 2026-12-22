export const CONTACT_STATUSES = ['NEW', 'READ', 'REPLIED', 'ARCHIVED'];

export const CONTACT_STATUS_LABELS = {
  NEW: 'New',
  READ: 'Read',
  REPLIED: 'Replied',
  ARCHIVED: 'Archived',
};

export function normalizeContactStatus(input) {
  if (typeof input !== 'string') return null;
  const upper = input.trim().toUpperCase();
  return CONTACT_STATUSES.includes(upper) ? upper : null;
}
