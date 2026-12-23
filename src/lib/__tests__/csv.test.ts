import { describe, expect, it } from 'vitest'
import { buildExpensesCsv, buildSettlementsCsv, csvFileName, toCsv, type CsvData } from '../csv'

const base: CsvData = {
  people: [
    { id: 'p1', name: '阿明', color: '#000', isDefault: true },
    { id: 'p2', name: '小美', color: '#111', isDefault: false },
  ],
  categories: [{ id: 'c1', name: '餐飲', icon: '🍜', color: '#222', sortOrder: 1 }],
  merchants: [{ id: 'm1', name: '全聯', defaultCategoryId: 'c1' }],
  expenses: [
    { id: 'e2', date: '2026-12-02', time: '09:00', amount: 300, categoryId: 'c1', merchantId: null, title: '早餐, 兩人',
      note: '他說 "好吃"', payerPersonId: 'p2', splitType: 'single_person', isSettled: true, createdAt: '2026-12-02T01:00:00Z', updatedAt: '' },
    { id: 'e1', date: '2026-12-01', time: '19:30', amount: 101, categoryId: 'c1', merchantId: 'm1', title: '晚餐',
      note: null, payerPersonId: 'p1', splitType: 'equal', isSettled: false, createdAt: '2026-12-01T11:30:00Z', updatedAt: '' },
  ],
  expenseShares: [
    { id: 's1', expenseId: 'e1', personId: 'p1', shareAmount: 50.5, shareRatio: 0.5 },
    { id: 's2', expenseId: 'e1', personId: 'p2', shareAmount: 50.5, shareRatio: 0.5 },
    { id: 's3', expenseId: 'e2', personId: 'p1', shareAmount: 300, shareRatio: 1 },
  ],
  settlements: [
    { id: 't1', fromPersonId: 'p2', toPersonId: 'p1', amount: 249.5, date: '2026-12-03', note: '=1+1', createdAt: '2026-12-03T00:00:00Z' },
  ],
}

const lines = (csv: string) => csv.split('\r\n').filter(Boolean)

describe('toCsv', () => {
  it('quotes commas, quotes and line breaks and ends every row with CRLF', () => {
    expect(toCsv([['a,b', 'say "hi"', 'x\ny', 1, null, true]])).toBe('"a,b","say ""hi""","x\ny",1,,是\r\n')
  })

  it('defuses text that a spreadsheet would run as a formula, but keeps negative numbers', () => {
    expect(toCsv([['=SUM(A1)', '+1', '-2', '@x', -5]])).toBe("'=SUM(A1),'+1,'-2,'@x,-5\r\n")
  })
})

describe('buildExpensesCsv', () => {
  it('writes names instead of ids, oldest first, with a share column per person', () => {
    const rows = lines(buildExpensesCsv(base))
    expect(rows[0]).toBe('日期,時間,標題,類別,商家,金額,付款人,分帳方式,阿明 分攤,小美 分攤,已結清,備註')
    expect(rows[1]).toBe('2026-12-01,19:30,晚餐,餐飲,全聯,101,阿明,平分,50.5,50.5,否,')
    expect(rows[2]).toBe('2026-12-02,09:00,"早餐, 兩人",餐飲,,300,小美,單人全擔,300,,是,"他說 ""好吃"""')
    expect(rows).toHaveLength(3)
    expect(buildExpensesCsv(base)).not.toMatch(/\b(p1|p2|c1|m1|e1|e2)\b/)
  })

  it('still writes the header when there are no expenses', () => {
    expect(lines(buildExpensesCsv({ ...base, expenses: [], expenseShares: [] }))).toHaveLength(1)
  })
})

describe('buildSettlementsCsv', () => {
  it('writes who paid whom and defuses formula-like notes', () => {
    const rows = lines(buildSettlementsCsv(base))
    expect(rows).toEqual(['日期,付款人,收款人,金額,備註', "2026-12-03,小美,阿明,249.5,'=1+1"])
  })
})

describe('csvFileName', () => {
  it('includes the kind and the date', () => {
    expect(csvFileName('expenses', '2026-12-24')).toBe('pocket-treaty-expenses-2026-12-24.csv')
    expect(csvFileName('settlements', '2026-12-24')).toBe('pocket-treaty-settlements-2026-12-24.csv')
  })
})
