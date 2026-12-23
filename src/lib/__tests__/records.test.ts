import { describe, expect, it } from 'vitest'
import { activeFilterCount, filterRecords, rangeBounds, type RecordFilter } from '../records'
import type { Expense } from '../../types/database'

const e = (id: string, date: string, time = '12:00', categoryId = 'lunch', payer = 'me'): Expense => ({
  id, date, time, amount: 100, categoryId, merchantId: null, title: id, note: null, payerPersonId: payer,
  splitType: 'equal', isSettled: false, createdAt: '', updatedAt: '',
})

// Wednesday 24 Dec 2026, local time
const today = new Date(2026, 11, 24, 10, 0)
const all: RecordFilter = { categoryId: 'all', payerId: 'all', range: 'all' }
const list = [
  e('nov30', '2026-11-30'), e('dec01', '2026-12-01'), e('dec21a', '2026-12-21', '08:00'), e('dec21b', '2026-12-21', '20:00', 'dinner', 'girlfriend'),
  e('dec27', '2026-12-27'), e('dec28', '2026-12-28'), e('jan01', '2027-01-01'),
]
const ids = (r: Expense[]) => r.map(x => x.id)

describe('rangeBounds', () => {
  it('gives Monday-to-Sunday weeks and calendar months', () => {
    expect(rangeBounds('all', today)).toBeNull()
    expect(rangeBounds('week', today)).toEqual({ from: '2026-12-21', to: '2026-12-27' })
    expect(rangeBounds('month', today)).toEqual({ from: '2026-12-01', to: '2026-12-31' })
    expect(rangeBounds('last_month', today)).toEqual({ from: '2026-11-01', to: '2026-11-30' })
    expect(rangeBounds('last_month', new Date(2027, 0, 15))).toEqual({ from: '2026-12-01', to: '2026-12-31' })
  })
})

describe('filterRecords', () => {
  it('sorts newest first, by date then time', () => {
    expect(ids(filterRecords(list, all, today))).toEqual(['jan01', 'dec28', 'dec27', 'dec21b', 'dec21a', 'dec01', 'nov30'])
  })

  it('keeps both ends of a range', () => {
    expect(ids(filterRecords(list, { ...all, range: 'week' }, today))).toEqual(['dec27', 'dec21b', 'dec21a'])
    expect(ids(filterRecords(list, { ...all, range: 'month' }, today))).toEqual(['dec28', 'dec27', 'dec21b', 'dec21a', 'dec01'])
    expect(ids(filterRecords(list, { ...all, range: 'last_month' }, today))).toEqual(['nov30'])
  })

  it('combines date, category and payer', () => {
    expect(ids(filterRecords(list, { categoryId: 'dinner', payerId: 'girlfriend', range: 'week' }, today))).toEqual(['dec21b'])
    expect(ids(filterRecords(list, { categoryId: 'dinner', payerId: 'me', range: 'week' }, today))).toEqual([])
  })

  it('does not change the list it was given', () => {
    const copy = [...list]
    filterRecords(list, all, today)
    expect(list).toEqual(copy)
  })
})

describe('activeFilterCount', () => {
  it('counts each filter that is not "all"', () => {
    expect(activeFilterCount(all)).toBe(0)
    expect(activeFilterCount({ categoryId: 'x', payerId: 'me', range: 'month' })).toBe(3)
  })
})
