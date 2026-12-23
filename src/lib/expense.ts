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
 * The record saved by the add/edit form. A new expense starts unsettled with no merchant
 * (or the copied expense's merchant when it was made with "copy").
 * An edit keeps what the form does not show (createdAt, merchant, settled flag), so saving
 * an edit only changes the fields the user could see.
 */
export function buildExpenseRecord(id: string, form: ExpenseForm, now: string, existing?: Expense, copiedFrom?: Expense): Expense {
  return {
    id,
    date: form.date,
    time: form.time,
    amount: form.amount,
    categoryId: form.categoryId,
    merchantId: existing ? existing.merchantId : (copiedFrom?.merchantId ?? null),
    title: form.title.trim(),
    note: form.note.trim() || null,
    payerPersonId: form.payerPersonId,
    splitType: form.splitType,
    isSettled: existing?.isSettled ?? false,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  }
}

/** Form values for "copy this expense": same title, amount, category, payer, split and note, dated now. */
export function copyForm(source: Expense, date: string, time: string): ExpenseForm {
  return {
    date,
    time,
    amount: source.amount,
    categoryId: source.categoryId,
    title: source.title,
    note: source.note ?? '',
    payerPersonId: source.payerPersonId,
    splitType: source.splitType,
  }
}
