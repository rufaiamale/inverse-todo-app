import { describe, expect, it } from 'vitest'
import {
  MAX_ITEM_TEXT_LENGTH,
  formatDueDate,
  groupItemsForDateView,
  isItemInTodayView,
  isItemInUpcomingView,
  type TodoItem,
  validateItemText,
} from './items'

describe('validateItemText', () => {
  it('rejects blank item text and text over the limit', () => {
    expect(validateItemText(' \n ')).toBe('Please enter an item.')
    expect(validateItemText('x'.repeat(MAX_ITEM_TEXT_LENGTH + 1))).toBe(
      `Item text must be ${MAX_ITEM_TEXT_LENGTH} characters or fewer.`,
    )
  })

  it('accepts trimmed text at the limit', () => {
    expect(validateItemText(` ${'x'.repeat(MAX_ITEM_TEXT_LENGTH)} `)).toBeNull()
  })
})

function item(overrides: Partial<TodoItem>): TodoItem {
  return {
    id: 'item-1', list_id: 'list-1', text: 'Task', is_done: false,
    due_date: '2026-12-24', position: 0, created_at: '', updated_at: '',
    ...overrides,
  }
}

describe('date view grouping', () => {
  const today = '2026-12-24'

  it('puts overdue and due-today open items into Today, excluding undated and done items by default', () => {
    const overdue = item({ id: 'overdue', due_date: '2026-12-23' })
    const dueToday = item({ id: 'today' })
    const future = item({ id: 'future', due_date: '2026-12-25' })
    const undated = item({ id: 'undated', due_date: null })
    const done = item({ id: 'done', is_done: true })
    expect(isItemInTodayView(overdue, today)).toBe(true)
    expect(isItemInUpcomingView(future, today)).toBe(true)
    expect(groupItemsForDateView([overdue, dueToday, future, undated, done], 'today', false, today))
      .toEqual([
        { key: 'overdue', label: 'Overdue', items: [overdue] },
        { key: today, label: 'Today', items: [dueToday] },
      ])
  })

  it('groups upcoming items by date and reveals completed tasks only when requested', () => {
    const tomorrow = item({ id: 'tomorrow', due_date: '2026-12-25' })
    const later = item({ id: 'later', due_date: '2026-12-27' })
    const completed = item({ id: 'completed', due_date: '2026-12-25', is_done: true })
    expect(groupItemsForDateView([tomorrow, later, completed], 'upcoming', false, today))
      .toEqual([
        { key: '2026-12-25', label: formatDueDate('2026-12-25', today), items: [tomorrow] },
        { key: '2026-12-27', label: formatDueDate('2026-12-27', today), items: [later] },
      ])
    expect(groupItemsForDateView([tomorrow, completed], 'upcoming', true, today)[0].items)
      .toEqual([tomorrow, completed])
  })
})
