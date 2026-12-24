import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DateItemsPanel } from './DateItemsPanel'
import { getLocalTodayIso, getLocalTomorrowIso, type TodoItem } from '../lib/items'
import type { TodoList } from '../lib/lists'

const mocks = vi.hoisted(() => ({
  fetchDatedItems: vi.fn(),
  fetchListItems: vi.fn(),
  createListItem: vi.fn(),
  toggleListItemDone: vi.fn(),
  updateListItem: vi.fn(),
  deleteListItem: vi.fn(),
}))

vi.mock('../lib/items', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/items')>()
  return { ...actual, ...mocks }
})

const list: TodoList = {
  id: 'list-1', user_id: 'user-1', name: 'Work', created_at: '', updated_at: '', open_count: 2,
}

function task(overrides: Partial<TodoItem> = {}): TodoItem {
  return {
    id: 'task-1', list_id: list.id, text: 'Prepare review', is_done: false,
    due_date: getLocalTodayIso(), position: 0, created_at: '', updated_at: '', ...overrides,
  }
}

describe('DateItemsPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.fetchDatedItems.mockResolvedValue([])
    mocks.fetchListItems.mockResolvedValue([])
    mocks.createListItem.mockImplementation(async (listId: string, text: string, dueDate: string, position: number) => task({ id: 'new-task', list_id: listId, text, due_date: dueDate, position }))
  })

  it('completes a task and updates its source-list open count', async () => {
    const target = task()
    mocks.fetchDatedItems.mockResolvedValue([target])
    mocks.toggleListItemDone.mockResolvedValue({ ...target, is_done: true })
    const onOpenCountDelta = vi.fn()
    render(<DateItemsPanel view="today" lists={[list]} onOpenCountDelta={onOpenCountDelta} onOpenList={vi.fn()} onError={vi.fn()} onSuccess={vi.fn()} />)
    const completeButton = await screen.findByRole('button', { name: 'Complete Prepare review' })
    fireEvent.click(completeButton)
    await waitFor(() => expect(onOpenCountDelta).toHaveBeenCalledWith(list.id, -1))
    await waitFor(() => expect(screen.queryByText('Prepare review')).not.toBeInTheDocument())
  })

  it('creates a dated task in the selected list with Upcoming defaulting to tomorrow', async () => {
    const onOpenCountDelta = vi.fn()
    render(<DateItemsPanel view="upcoming" lists={[list]} onOpenCountDelta={onOpenCountDelta} onOpenList={vi.fn()} onError={vi.fn()} onSuccess={vi.fn()} />)
    const dateInput = await screen.findByLabelText('Task due date')
    expect(dateInput).toHaveValue(getLocalTomorrowIso())
    fireEvent.change(screen.getByRole('textbox', { name: 'New task' }), { target: { value: 'Send project update' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add task' }))
    await waitFor(() => expect(mocks.createListItem).toHaveBeenCalledWith(list.id, 'Send project update', getLocalTomorrowIso(), 0))
    expect(onOpenCountDelta).toHaveBeenCalledWith(list.id, 1)
  })

  it('defaults the Today composer to the local date', async () => {
    render(<DateItemsPanel view="today" lists={[list]} onOpenCountDelta={vi.fn()} onOpenList={vi.fn()} onError={vi.fn()} onSuccess={vi.fn()} />)
    expect(await screen.findByLabelText('Task due date')).toHaveValue(getLocalTodayIso())
  })
})
