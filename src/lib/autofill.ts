import type { Expense, SplitType } from '../types/database'

// Smart autofill — Phase 9
// Time-based category, plus amount/category/payer/split from an earlier expense with the same title.

export function suggestCategoryByTime(timeStr: string): string {
  const [h] = timeStr.split(':').map(Number)
  if (h >= 5 && h < 10) return 'breakfast'
  if (h >= 10 && h < 14) return 'lunch'
  if (h >= 14 && h < 17) return 'drinks'
  if (h >= 17 && h < 21) return 'dinner'
  return 'entertainment'  // late night / other
}

export interface HistorySuggestion {
  amount: number
  categoryId: string
  payerPersonId: string
  splitType: SplitType
  date: string        // when that expense was recorded, for the hint text
}

const normTitle = (t: string) => t.trim().toLowerCase()

/**
 * Same title as an earlier expense → that expense's amount, category, payer and split
 * (the most recent one when there are several). Null when nothing matches.
 */
export function suggestFromHistory(title: string, expenses: Expense[]): HistorySuggestion | null {
  const key = normTitle(title)
  if (!key) return null
  let best: Expense | null = null
  for (const e of expenses) {
    if (normTitle(e.title) !== key) continue
    if (!best || `${e.date}${e.time}${e.createdAt}` > `${best.date}${best.time}${best.createdAt}`) best = e
  }
  return best && {
    amount: best.amount,
    categoryId: best.categoryId,
    payerPersonId: best.payerPersonId,
    splitType: best.splitType,
    date: best.date,
  }
}

// Not yet: category by merchant (the form has no merchant field yet)
