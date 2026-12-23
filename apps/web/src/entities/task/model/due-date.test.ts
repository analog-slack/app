import { expect, it } from 'vitest';

import { getTodayDate, matchesDueDateFilters, shiftDate } from '@/entities/task';

const today = '2026-12-17';

it('formats the current local date and shifts a date by days', () => {
  expect(getTodayDate(new Date(2026, 11, 17, 12))).toBe('2026-12-17');
  expect(shiftDate(today, 7)).toBe('2026-12-24');
});

it('matches overdue, today, upcoming and missing due dates', () => {
  expect(matchesDueDateFilters('2026-12-16', ['overdue'], today)).toBe(true);
  expect(matchesDueDateFilters(today, ['overdue'], today)).toBe(false);

  expect(matchesDueDateFilters(today, ['today'], today)).toBe(true);
  expect(matchesDueDateFilters('2026-12-18', ['week'], today)).toBe(true);
  expect(matchesDueDateFilters('2026-12-24', ['week'], today)).toBe(true);
  expect(matchesDueDateFilters('2026-12-25', ['week'], today)).toBe(false);
  expect(matchesDueDateFilters('2026-12-25', ['later'], today)).toBe(true);

  expect(matchesDueDateFilters(null, ['none'], today)).toBe(true);
  expect(matchesDueDateFilters(null, ['overdue'], today)).toBe(false);
  expect(matchesDueDateFilters('2026-12-16', ['none'], today)).toBe(false);
  expect(matchesDueDateFilters('2026-12-16', [], today)).toBe(true);
});

it('uses OR semantics between due date filters', () => {
  expect(matchesDueDateFilters(null, ['overdue', 'none'], today)).toBe(true);
  expect(matchesDueDateFilters('2026-12-16', ['today', 'later'], today)).toBe(false);
  expect(matchesDueDateFilters('2026-12-25', ['today', 'later'], today)).toBe(true);
});
