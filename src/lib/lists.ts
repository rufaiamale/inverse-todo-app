import { supabase } from './supabase'

export const MAX_LIST_NAME_LENGTH = 80

export interface TodoList {
  id: string
  user_id: string
  name: string
  created_at: string
  updated_at: string
  open_count: number
}

export interface ListShare {
  id: string
  list_id: string
  shared_with_user_id: string
  shared_with_email: string
  created_at: string
}

export function validateListName(name: string): string | null {
  const trimmed = name.trim()

  if (!trimmed) {
    return 'Please enter a list name.'
  }

  if (trimmed.length > MAX_LIST_NAME_LENGTH) {
    return `List name must be ${MAX_LIST_NAME_LENGTH} characters or fewer.`
  }

  return null
}

export function validateShareEmail(email: string): string | null {
  const trimmed = email.trim()
  if (!trimmed) return 'Enter the email address of the person to invite.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return 'Enter a valid email address.'
  return null
}

function formatListError(error: unknown, fallback: string): string {
  const message =
    error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
      ? error.message
      : ''
  const lower = message.toLowerCase()

  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Unable to reach the server. Check your connection and try again.'
  }

  if (lower.includes('row-level security') || lower.includes('permission denied')) {
    return 'You do not have permission to perform this action.'
  }

  if (lower.includes('list_shares') && (lower.includes('schema cache') || lower.includes('pgrst205'))) {
    return 'List sharing is not set up in Supabase yet. Apply supabase/migrations/20261224020000_add_list_sharing.sql in the Supabase SQL Editor, then retry.'
  }

  return message || fallback
}

export async function fetchUserLists(): Promise<TodoList[]> {
  if (!supabase) {
    throw new Error('Supabase is not configured.')
  }

  const { data: lists, error: listsError } = await supabase
    .from('todo_lists')
    .select('id, user_id, name, created_at, updated_at')
    .order('created_at', { ascending: true })

  if (listsError) {
    throw new Error(formatListError(listsError, 'Could not load your lists.'))
  }

  const rows = lists ?? []
  if (rows.length === 0) {
    return []
  }

  const listIds = rows.map((list) => list.id)
  const { data: openItems, error: itemsError } = await supabase
    .from('todo_items')
    .select('list_id')
    .in('list_id', listIds)
    .eq('is_done', false)

  if (itemsError) {
    throw new Error(formatListError(itemsError, 'Could not load open item counts.'))
  }

  const countsByList = new Map<string, number>()
  for (const item of openItems ?? []) {
    countsByList.set(item.list_id, (countsByList.get(item.list_id) ?? 0) + 1)
  }

  return rows.map((list) => ({
    ...list,
    open_count: countsByList.get(list.id) ?? 0,
  }))
}

export async function fetchListShares(listId: string): Promise<ListShare[]> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase
    .from('list_shares')
    .select('id, list_id, shared_with_user_id, shared_with_email, created_at')
    .eq('list_id', listId)
    .order('created_at', { ascending: true })
  if (error) throw new Error(formatListError(error, 'Could not load collaborators.'))
  return data ?? []
}

export async function shareListWithEmail(listId: string, email: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.rpc('share_todo_list_with_email', {
    target_list_id: listId,
    invited_email: email.trim(),
  })
  if (error) throw new Error(formatListError(error, 'Could not share this list.'))
}

export async function removeListShare(listId: string, userId: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.rpc('remove_todo_list_share', {
    target_list_id: listId,
    target_user_id: userId,
  })
  if (error) throw new Error(formatListError(error, 'Could not remove this collaborator.'))
}

export async function createUserList(userId: string, rawName: string): Promise<TodoList> {
  if (!supabase) {
    throw new Error('Supabase is not configured.')
  }

  const name = rawName.trim()
  const { data, error } = await supabase
    .from('todo_lists')
    .insert({ user_id: userId, name })
    .select('id, user_id, name, created_at, updated_at')
    .single()

  if (error || !data) {
    throw new Error(formatListError(error, 'Could not create the list.'))
  }

  return {
    ...data,
    open_count: 0,
  }
}

export async function renameUserList(
  userId: string,
  listId: string,
  rawName: string,
): Promise<Omit<TodoList, 'open_count'>> {
  if (!supabase) {
    throw new Error('Supabase is not configured.')
  }

  const name = rawName.trim()
  const { data, error } = await supabase
    .from('todo_lists')
    .update({ name, updated_at: new Date().toISOString() })
    .eq('id', listId)
    .eq('user_id', userId)
    .select('id, user_id, name, created_at, updated_at')
    .single()

  if (error || !data) {
    throw new Error(formatListError(error, 'Could not rename the list.'))
  }

  return data
}

export async function deleteUserList(userId: string, listId: string): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase is not configured.')
  }

  const { error } = await supabase
    .from('todo_lists')
    .delete()
    .eq('id', listId)
    .eq('user_id', userId)

  if (error) {
    throw new Error(formatListError(error, 'Could not delete the list.'))
  }
}
