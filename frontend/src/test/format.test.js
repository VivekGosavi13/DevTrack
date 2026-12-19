import { describe, expect, it } from 'vitest';

import { dueLabel, initials, relativeTime, toDateInput } from '../utils/format.js';

describe('format helpers', () => {
  it('builds initials from a name', () => {
    expect(initials('Vivek Gosavi')).toBe('VG');
    expect(initials('Cher')).toBe('C');
  });

  it('formats a date input value', () => {
    expect(toDateInput('2026-12-18T10:00:00.000Z')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(toDateInput(null)).toBe('');
  });

  it('labels due dates relative to today', () => {
    const today = new Date();
    expect(dueLabel(today.toISOString())).toBe('Today');

    const tomorrow = new Date(today.getTime() + 86400000);
    expect(dueLabel(tomorrow.toISOString())).toBe('Tomorrow');

    const yesterday = new Date(today.getTime() - 86400000);
    expect(dueLabel(yesterday.toISOString())).toBe('Yesterday');
  });

  it('describes recent timestamps', () => {
    expect(relativeTime(new Date().toISOString())).toBe('just now');
    expect(relativeTime(new Date(Date.now() - 5 * 60000).toISOString())).toBe('5m ago');
  });
});
