// CSV Export — Phase 8
// Pure builders (tested) plus small download wrappers used by SettingsPage.

import type { Category, Expense, ExpenseShare, Merchant, Person, Settlement } from '../types/database'
import { useAppStore } from '../stores/useAppStore'
import { todayStr } from './date'

export type CsvCell = string | number | boolean | null | undefined

const SPLIT_LABEL: Record<string, string> = {
  equal: '平分',
  single_person: '單人全擔',
  none: '不分帳',
  custom: '自訂',
}

// A text cell starting with one of these is run as a formula by Excel / Sheets.
const FORMULA_START = /^[=+\-@\t\r]/

function cellText(value: CsvCell): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'boolean') return value ? '是' : '否'
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : ''
  return FORMULA_START.test(value) ? `'${value}` : value
}

function quote(text: string): string {
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/** RFC 4180 CSV with CRLF line ends. Text that would start a formula gets a leading apostrophe. */
export function toCsv(rows: CsvCell[][]): string {
  return rows.map(row => row.map(c => quote(cellText(c))).join(',')).join('\r\n') + '\r\n'
}

export interface CsvData {
  people: Person[]
  categories: Category[]
  merchants: Merchant[]
  expenses: Expense[]
  expenseShares: ExpenseShare[]
  settlements: Settlement[]
}

function byDateTime<T extends { date: string; time?: string; createdAt: string }>(a: T, b: T): number {
  return a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? '') || a.createdAt.localeCompare(b.createdAt)
}

/** One row per expense, oldest first, with each person's share in its own column. Names, never ids. */
export function buildExpensesCsv(data: CsvData): string {
  const personName = new Map(data.people.map(p => [p.id, p.name]))
  const categoryName = new Map(data.categories.map(c => [c.id, c.name]))
  const merchantName = new Map(data.merchants.map(m => [m.id, m.name]))
  const sharesByExpense = new Map<string, ExpenseShare[]>()
  for (const s of data.expenseShares) {
    const list = sharesByExpense.get(s.expenseId) ?? []
    list.push(s)
    sharesByExpense.set(s.expenseId, list)
  }

  const header: CsvCell[] = [
    '日期', '時間', '標題', '類別', '商家', '金額', '付款人', '分帳方式',
    ...data.people.map(p => `${p.name} 分攤`),
    '已結清', '備註',
  ]
  const rows = [...data.expenses].sort(byDateTime).map(e => {
    const shares = sharesByExpense.get(e.id) ?? []
    const shareOf = (personId: string) => {
      const own = shares.filter(s => s.personId === personId)
      return own.length ? own.reduce((sum, s) => sum + s.shareAmount, 0) : null
    }
    return [
      e.date, e.time, e.title,
      categoryName.get(e.categoryId) ?? '',
      e.merchantId ? merchantName.get(e.merchantId) ?? '' : '',
      e.amount,
      personName.get(e.payerPersonId) ?? '',
      SPLIT_LABEL[e.splitType] ?? e.splitType,
      ...data.people.map(p => shareOf(p.id)),
      e.isSettled,
      e.note,
    ] as CsvCell[]
  })
  return toCsv([header, ...rows])
}

/** One row per settlement payment, oldest first. */
export function buildSettlementsCsv(data: Pick<CsvData, 'people' | 'settlements'>): string {
  const personName = new Map(data.people.map(p => [p.id, p.name]))
  const header: CsvCell[] = ['日期', '付款人', '收款人', '金額', '備註']
  const rows = [...data.settlements].sort(byDateTime).map(s => [
    s.date,
    personName.get(s.fromPersonId) ?? '',
    personName.get(s.toPersonId) ?? '',
    s.amount,
    s.note,
  ] as CsvCell[])
  return toCsv([header, ...rows])
}

export function csvFileName(kind: 'expenses' | 'settlements', date = todayStr()): string {
  return `pocket-treaty-${kind}-${date}.csv`
}

function downloadCsv(fileName: string, csv: string): void {
  // BOM so Excel opens the Chinese text as UTF-8
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

export function exportExpensesCSV(): void {
  downloadCsv(csvFileName('expenses'), buildExpensesCsv(useAppStore.getState()))
}

export function exportSettlementsCSV(): void {
  downloadCsv(csvFileName('settlements'), buildSettlementsCsv(useAppStore.getState()))
}
