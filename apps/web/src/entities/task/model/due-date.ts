export const DUE_DATE_FILTERS = ['overdue', 'today', 'week', 'later', 'none'] as const;
export type DueDateFilter = (typeof DUE_DATE_FILTERS)[number];

export function formatDateOnly(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayDate(now = new Date()): string {
  return formatDateOnly(now);
}

export function shiftDate(value: string, days: number): string {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  return formatDateOnly(date);
}

export function matchesDueDateFilters(
  dueDate: string | null,
  filters: readonly DueDateFilter[],
  today: string,
): boolean {
  if (filters.length === 0) return true;
  if (!dueDate) return filters.includes('none');

  const weekEnd = shiftDate(today, 7);
  return filters.some((filter) => {
    switch (filter) {
      case 'overdue':
        return dueDate < today;
      case 'today':
        return dueDate === today;
      case 'week':
        return dueDate > today && dueDate <= weekEnd;
      case 'later':
        return dueDate > weekEnd;
      case 'none':
        return false;
    }
  });
}
