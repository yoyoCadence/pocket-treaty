import type { Expense, SplitType } from '../types/database'

export interface ExpenseForm {
  date: string
  time: string
  amount: number
  categoryId: string
  title: string
  note: string
  payerPersonId: string
  splitType: SplitType
}

/**
 * The record saved by the add/edit form. A new expense starts unsettled with no merchant.
 * An edit keeps what the form does not show (createdAt, merchant, settled flag), so saving
 * an edit only changes the fields the user could see.
 */
export function buildExpenseRecord(id: string, form: ExpenseForm, now: string, existing?: Expense): Expense {
  return {
    id,
    date: form.date,
    time: form.time,
    amount: form.amount,
    categoryId: form.categoryId,
    merchantId: existing?.merchantId ?? null,
    title: form.title.trim(),
    note: form.note.trim() || null,
    payerPersonId: form.payerPersonId,
    splitType: form.splitType,
    isSettled: existing?.isSettled ?? false,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  }
}
