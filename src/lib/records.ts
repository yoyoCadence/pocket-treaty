import { endOfMonth, endOfWeek, format, startOfMonth, startOfWeek, subMonths } from 'date-fns'
import type { Expense } from '../types/database'

export type DateRange = 'all' | 'week' | 'month' | 'last_month'

export const DATE_RANGE_LABEL: Record<DateRange, string> = {
  all: '全部',
  week: '本週',
  month: '本月',
  last_month: '上個月',
}

export interface RecordFilter {
  categoryId: string   // 'all' or a category id
  payerId: string      // 'all' or a person id
  range: DateRange
}

const day = (d: Date) => format(d, 'yyyy-MM-dd')

/** Inclusive [from, to] YYYY-MM-DD bounds of a range, weeks starting Monday; null for 'all'. */
export function rangeBounds(range: DateRange, today: Date): { from: string; to: string } | null {
  switch (range) {
    case 'week':
      return { from: day(startOfWeek(today, { weekStartsOn: 1 })), to: day(endOfWeek(today, { weekStartsOn: 1 })) }
    case 'month':
      return { from: day(startOfMonth(today)), to: day(endOfMonth(today)) }
    case 'last_month': {
      const prev = subMonths(today, 1)
      return { from: day(startOfMonth(prev)), to: day(endOfMonth(prev)) }
    }
    default:
      return null
  }
}

/** The records list: matching expenses, newest first. */
export function filterRecords(expenses: Expense[], filter: RecordFilter, today: Date): Expense[] {
  const bounds = rangeBounds(filter.range, today)
  return expenses
    .filter(e => filter.categoryId === 'all' || e.categoryId === filter.categoryId)
    .filter(e => filter.payerId === 'all' || e.payerPersonId === filter.payerId)
    .filter(e => !bounds || (e.date >= bounds.from && e.date <= bounds.to))
    .sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`))
}

export function activeFilterCount(filter: RecordFilter): number {
  return (filter.categoryId !== 'all' ? 1 : 0) + (filter.payerId !== 'all' ? 1 : 0) + (filter.range !== 'all' ? 1 : 0)
}
