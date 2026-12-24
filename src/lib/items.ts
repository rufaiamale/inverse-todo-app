import { supabase } from './supabase'

export const MAX_ITEM_TEXT_LENGTH = 240

export interface TodoItem {
  id: string
  list_id: string
  text: string
  is_done: boolean
  due_date: string | null
  position: number
  created_at: string
  updated_at: string
}

export function validateItemText(text: string): string | null {
  const trimmed = text.trim()

  if (!trimmed) {
    return 'Please enter an item.'
  }

  if (trimmed.length > MAX_ITEM_TEXT_LENGTH) {
    return `Item text must be ${MAX_ITEM_TEXT_LENGTH} characters or fewer.`
  }

  return null
}

function getLocalTodayIso(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function isItemOverdue(item: Pick<TodoItem, 'is_done' | 'due_date'>): boolean {
  if (item.is_done || !item.due_date) return false
  return item.due_date < getLocalTodayIso()
}

export function formatDueDate(dueDate: string): string {
  const todayIso = getLocalTodayIso()
  if (dueDate === todayIso) return 'Today'

  const [y, m, d] = dueDate.split('-').map(Number)
  if (!y || !m || !d) return dueDate

  const date = new Date(y, m - 1, d)
  const now = new Date()
  const sameYear = date.getFullYear() === now.getFullYear()

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
}

function formatItemError(error: unknown, fallback: string): string {
  const message =
    error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
      ? error.message
      : ''
  const lower = message.toLowerCase()

  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Unable to reach the server. Check your connection and try again.'
  }

  if (lower.includes('row-level security') || lower.includes('permission denied')) {
    return 'You do not have permission to modify this item.'
  }

  return message || fallback
}

const ITEM_COLUMNS = 'id, list_id, text, is_done, due_date, position, created_at, updated_at'

export async function fetchListItems(listId: string): Promise<TodoItem[]> {
  if (!supabase) {
    throw new Error('Supabase is not configured.')
  }

  const { data, error } = await supabase
    .from('todo_items')
    .select(ITEM_COLUMNS)
    .eq('list_id', listId)
    .order('position', { ascending: true })
    .order('created_at', { ascending: true })

  if (error) {
    throw new Error(formatItemError(error, 'Could not load items for this list.'))
  }

  return data ?? []
}

export async function createListItem(
  listId: string,
  rawText: string,
  dueDate: string | null = null,
  position = 0,
): Promise<TodoItem> {
  if (!supabase) {
    throw new Error('Supabase is not configured.')
  }

  const text = rawText.trim()
  const normalizedDueDate = dueDate && dueDate.trim() ? dueDate.trim() : null
  const { data, error } = await supabase
    .from('todo_items')
    .insert({
      list_id: listId,
      text,
      is_done: false,
      due_date: normalizedDueDate,
      position,
    })
    .select(ITEM_COLUMNS)
    .single()

  if (error || !data) {
    throw new Error(formatItemError(error, 'Could not add the item.'))
  }

  return data
}

export async function updateListItem(
  itemId: string,
  rawText: string,
  dueDate: string | null = null,
): Promise<TodoItem> {
  if (!supabase) {
    throw new Error('Supabase is not configured.')
  }

  const text = rawText.trim()
  const normalizedDueDate = dueDate && dueDate.trim() ? dueDate.trim() : null
  const { data, error } = await supabase
    .from('todo_items')
    .update({
      text,
      due_date: normalizedDueDate,
      updated_at: new Date().toISOString(),
    })
    .eq('id', itemId)
    .select(ITEM_COLUMNS)
    .single()

  if (error || !data) {
    throw new Error(formatItemError(error, 'Could not update the item.'))
  }

  return data
}

export async function toggleListItemDone(itemId: string, isDone: boolean): Promise<TodoItem> {
  if (!supabase) {
    throw new Error('Supabase is not configured.')
  }

  const { data, error } = await supabase
    .from('todo_items')
    .update({ is_done: isDone, updated_at: new Date().toISOString() })
    .eq('id', itemId)
    .select(ITEM_COLUMNS)
    .single()

  if (error || !data) {
    throw new Error(formatItemError(error, 'Could not update item status.'))
  }

  return data
}

export async function deleteListItem(itemId: string): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase is not configured.')
  }

  const { error } = await supabase.from('todo_items').delete().eq('id', itemId)

  if (error) {
    throw new Error(formatItemError(error, 'Could not delete the item.'))
  }
}

export async function deleteCompletedListItems(listId: string): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase is not configured.')
  }

  const { error } = await supabase
    .from('todo_items')
    .delete()
    .eq('list_id', listId)
    .eq('is_done', true)

  if (error) {
    throw new Error(formatItemError(error, 'Could not clear completed items.'))
  }
}

export async function reorderListItems(
  updates: Array<{ id: string; position: number }>,
): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase is not configured.')
  }

  const client = supabase
  const now = new Date().toISOString()
  const results = await Promise.all(
    updates.map(({ id, position }) =>
      client
        .from('todo_items')
        .update({ position, updated_at: now })
        .eq('id', id),
    ),
  )

  const failed = results.find((result) => result.error)
  if (failed?.error) {
    throw new Error(formatItemError(failed.error, 'Could not save the new item order.'))
  }
}
