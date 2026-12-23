import { supabase } from './supabase'

export const MAX_ITEM_TEXT_LENGTH = 240

export interface TodoItem {
  id: string
  list_id: string
  text: string
  is_done: boolean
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

export async function fetchListItems(listId: string): Promise<TodoItem[]> {
  if (!supabase) {
    throw new Error('Supabase is not configured.')
  }

  const { data, error } = await supabase
    .from('todo_items')
    .select('id, list_id, text, is_done, created_at, updated_at')
    .eq('list_id', listId)
    .order('created_at', { ascending: true })

  if (error) {
    throw new Error(formatItemError(error, 'Could not load items for this list.'))
  }

  return data ?? []
}

export async function createListItem(listId: string, rawText: string): Promise<TodoItem> {
  if (!supabase) {
    throw new Error('Supabase is not configured.')
  }

  const text = rawText.trim()
  const { data, error } = await supabase
    .from('todo_items')
    .insert({ list_id: listId, text, is_done: false })
    .select('id, list_id, text, is_done, created_at, updated_at')
    .single()

  if (error || !data) {
    throw new Error(formatItemError(error, 'Could not add the item.'))
  }

  return data
}

export async function updateListItemText(itemId: string, rawText: string): Promise<TodoItem> {
  if (!supabase) {
    throw new Error('Supabase is not configured.')
  }

  const text = rawText.trim()
  const { data, error } = await supabase
    .from('todo_items')
    .update({ text, updated_at: new Date().toISOString() })
    .eq('id', itemId)
    .select('id, list_id, text, is_done, created_at, updated_at')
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
    .select('id, list_id, text, is_done, created_at, updated_at')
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
