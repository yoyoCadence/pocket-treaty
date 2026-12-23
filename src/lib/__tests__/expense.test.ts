import { describe, expect, it } from 'vitest'
import { buildExpenseRecord, copyForm, type ExpenseForm } from '../expense'
import type { Expense } from '../../types/database'

const form: ExpenseForm = {
  date: '2026-12-24', time: '12:30', amount: 240, categoryId: 'lunch', title: '  便當  ', note: '  ',
  payerPersonId: 'me', splitType: 'equal',
}

describe('buildExpenseRecord', () => {
  it('starts a new expense unsettled, with no merchant, and trims text', () => {
    const e = buildExpenseRecord('exp_1', form, '2026-12-24T04:30:00Z')
    expect(e).toMatchObject({ id: 'exp_1', title: '便當', note: null, merchantId: null, isSettled: false,
      createdAt: '2026-12-24T04:30:00Z', updatedAt: '2026-12-24T04:30:00Z', amount: 240 })
  })

  it('keeps the merchant, the settled flag and createdAt when an expense is edited', () => {
    const existing: Expense = {
      id: 'exp_9', date: '2026-12-01', time: '08:00', amount: 100, categoryId: 'breakfast', merchantId: 'm_7-11',
      title: '舊', note: '舊備註', payerPersonId: 'girlfriend', splitType: 'none', isSettled: true,
      createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z',
    }
    const e = buildExpenseRecord('exp_9', { ...form, note: '新備註' }, '2026-12-24T05:00:00Z', existing)
    expect(e.merchantId).toBe('m_7-11')
    expect(e.isSettled).toBe(true)
    expect(e.createdAt).toBe('2026-12-01T00:00:00Z')
    expect(e.updatedAt).toBe('2026-12-24T05:00:00Z')
    // the visible fields come from the form
    expect(e).toMatchObject({ date: '2026-12-24', amount: 240, title: '便當', note: '新備註', payerPersonId: 'me', splitType: 'equal' })
  })
})

describe('copying an expense', () => {
  const source: Expense = {
    id: 'exp_3', date: '2026-12-20', time: '19:00', amount: 580, categoryId: 'dinner', merchantId: 'm_ramen',
    title: '拉麵', note: null, payerPersonId: 'girlfriend', splitType: 'single_person', isSettled: true,
    createdAt: '2026-12-20T11:00:00Z', updatedAt: '2026-12-20T11:00:00Z',
  }

  it('fills the form from the source but dates it now', () => {
    expect(copyForm(source, '2026-12-24', '20:15')).toEqual({
      date: '2026-12-24', time: '20:15', amount: 580, categoryId: 'dinner', title: '拉麵', note: '',
      payerPersonId: 'girlfriend', splitType: 'single_person',
    })
  })

  it('saves a new, unsettled expense that keeps the merchant', () => {
    const e = buildExpenseRecord('exp_new', copyForm(source, '2026-12-24', '20:15'), '2026-12-24T12:15:00Z', undefined, source)
    expect(e).toMatchObject({ id: 'exp_new', merchantId: 'm_ramen', isSettled: false, createdAt: '2026-12-24T12:15:00Z', date: '2026-12-24' })
  })
})
