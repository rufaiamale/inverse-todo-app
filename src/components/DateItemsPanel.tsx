import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { CalendarDays, Check, ChevronDown, Circle, Pencil, Plus, RefreshCw, Trash2, X } from 'lucide-react'
import type { TodoList } from '../lib/lists'
import {
  MAX_ITEM_TEXT_LENGTH,
  createListItem,
  deleteListItem,
  fetchDatedItems,
  fetchListItems,
  formatDueDate,
  getLocalTodayIso,
  getLocalTomorrowIso,
  groupItemsForDateView,
  toggleListItemDone,
  updateListItem,
  validateItemText,
  type TodoItem,
} from '../lib/items'

interface DateItemsPanelProps {
  view: 'today' | 'upcoming'
  lists: TodoList[]
  onOpenCountDelta: (listId: string, delta: number) => void
  onOpenList: (listId: string) => void
  onError: (message: string | null) => void
  onSuccess: (message: string | null) => void
}

export function DateItemsPanel({ view, lists, onOpenCountDelta, onOpenList, onError, onSuccess }: DateItemsPanelProps) {
  const listIdsKey = lists.map((list) => list.id).join(',')
  const listById = useMemo(() => new Map(lists.map((list) => [list.id, list])), [lists])
  const [items, setItems] = useState<TodoItem[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [includeCompleted, setIncludeCompleted] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editText, setEditText] = useState('')
  const [editDate, setEditDate] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [newText, setNewText] = useState('')
  const [newDate, setNewDate] = useState(view === 'today' ? getLocalTodayIso() : getLocalTomorrowIso())
  const [newListId, setNewListId] = useState(lists[0]?.id ?? '')
  const [adding, setAdding] = useState(false)
  const requestIdRef = useRef(0)

  const loadItems = useCallback(async () => {
    const requestId = ++requestIdRef.current
    setLoading(true)
    setLoadError(null)
    try {
      const fetched = await fetchDatedItems(listIdsKey ? listIdsKey.split(',') : [])
      if (requestId === requestIdRef.current) setItems(fetched)
    } catch (error) {
      if (requestId === requestIdRef.current) setLoadError(error instanceof Error ? error.message : 'Could not load dated tasks.')
    } finally {
      if (requestId === requestIdRef.current) setLoading(false)
    }
  }, [listIdsKey])

  useEffect(() => { void loadItems() }, [loadItems])
  useEffect(() => { setIncludeCompleted(false); setEditingId(null) }, [view])
  useEffect(() => {
    setNewDate(view === 'today' ? getLocalTodayIso() : getLocalTomorrowIso())
  }, [view])
  useEffect(() => {
    if (!lists.some((list) => list.id === newListId)) setNewListId(lists[0]?.id ?? '')
  }, [lists, newListId])

  const groups = useMemo(
    () => groupItemsForDateView(items, view, includeCompleted),
    [items, view, includeCompleted],
  )
  const today = getLocalTodayIso()
  const belongsToView = (item: TodoItem) => Boolean(item.due_date && (view === 'today' ? item.due_date <= today : item.due_date > today))
  const openCount = items.filter((item) => !item.is_done && belongsToView(item)).length
  const completedCount = items.filter((item) => item.is_done && belongsToView(item)).length

  const handleToggle = async (item: TodoItem) => {
    if (busyId) return
    setBusyId(item.id)
    onError(null)
    try {
      const updated = await toggleListItemDone(item.id, !item.is_done)
      setItems((current) => current.map((entry) => entry.id === updated.id ? updated : entry))
      onOpenCountDelta(item.list_id, item.is_done ? 1 : -1)
      onSuccess(item.is_done ? 'Task reopened.' : 'Task completed.')
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not update the task.')
    } finally {
      setBusyId(null)
    }
  }

  const handleSave = async (event: FormEvent<HTMLFormElement>, item: TodoItem) => {
    event.preventDefault()
    if (busyId) return
    const validationError = validateItemText(editText)
    if (validationError) { onError(validationError); return }
    setBusyId(item.id)
    onError(null)
    try {
      const updated = await updateListItem(item.id, editText, editDate || null)
      setItems((current) => current.map((entry) => entry.id === updated.id ? updated : entry))
      setEditingId(null)
      onSuccess('Task updated.')
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not update the task.')
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (item: TodoItem) => {
    if (busyId) return
    setBusyId(item.id)
    onError(null)
    try {
      await deleteListItem(item.id)
      setItems((current) => current.filter((entry) => entry.id !== item.id))
      if (!item.is_done) onOpenCountDelta(item.list_id, -1)
      onSuccess('Task deleted.')
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not delete the task.')
    } finally {
      setBusyId(null)
    }
  }

  const handleAdd = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (adding) return
    const validationError = validateItemText(newText)
    if (validationError) { onError(validationError); return }
    if (!newDate) { onError('Choose a due date for this task.'); return }
    if (!newListId || !lists.some((list) => list.id === newListId)) {
      onError('Choose a list for this task.')
      return
    }
    setAdding(true)
    onError(null)
    try {
      const existing = await fetchListItems(newListId)
      const position = existing.reduce((max, item) => Math.max(max, item.position ?? 0), -1) + 1
      const created = await createListItem(newListId, newText, newDate || null, position)
      setItems((current) => [...current, created])
      onOpenCountDelta(newListId, 1)
      setNewText('')
      onSuccess('Task added.')
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not add the task.')
    } finally {
      setAdding(false)
    }
  }

  return (
    <section className="date-view" aria-labelledby="page-title">
      <header className="date-view-header">
        <div>
          <p className="eyebrow">YOUR TASKS</p>
          <h1 id="page-title">{view === 'today' ? 'Today' : 'Upcoming'}<span className="title-period">.</span></h1>
          <p className="date-view-caption">{view === 'today' ? 'A clear view of what needs your attention today.' : 'Plan ahead, one day at a time.'}</p>
        </div>
        <div className="date-view-count"><span>{openCount}</span><small>OPEN</small></div>
      </header>

      {!loading && !loadError && (
        <div className="date-view-tools">
          <span>{openCount} open {openCount === 1 ? 'task' : 'tasks'}{completedCount ? ` · ${completedCount} completed` : ''}</span>
          {completedCount > 0 && (
            <button type="button" className="text-action" onClick={() => setIncludeCompleted((value) => !value)}>
              {includeCompleted ? 'Hide completed' : `Show completed (${completedCount})`}
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="date-view-state" aria-busy="true"><RefreshCw size={17} className="spin" /> Loading tasks…</div>
      ) : loadError ? (
        <div className="date-view-state is-error" role="alert"><p>{loadError}</p><button type="button" className="button-secondary" onClick={() => void loadItems()}>Try again</button></div>
      ) : groups.length === 0 ? (
        <div className="date-view-state date-view-empty">
          <span className="empty-icon"><CalendarDays size={22} /></span>
          <h2>{includeCompleted ? 'No tasks in this view' : view === 'today' ? 'You’re all caught up' : 'Nothing scheduled yet'}</h2>
          <p>{view === 'today' ? 'Add a task for today or enjoy the breathing room.' : 'Add a task and choose when you want to work on it.'}</p>
        </div>
      ) : (
        <div className="date-groups">
          {groups.map((group) => (
            <section className="date-group" key={group.key} aria-label={group.label}>
              <h2 className={group.key === 'overdue' ? 'is-overdue' : ''}>{group.label}<span>{group.items.length}</span></h2>
              <ul className="task-list">
                {group.items.map((item) => {
                  const list = listById.get(item.list_id)
                  const editing = editingId === item.id
                  return (
                    <li className={`task-row date-task-row${item.is_done ? ' is-done' : ''}`} key={item.id}>
                      <button type="button" className="task-check-btn" aria-label={item.is_done ? `Reopen ${item.text}` : `Complete ${item.text}`} aria-pressed={item.is_done} disabled={busyId === item.id} onClick={() => void handleToggle(item)}>
                        <span className="task-check" aria-hidden="true">{item.is_done && <Check size={13} />}</span>
                      </button>
                      {editing ? (
                        <form className="date-edit-form" onSubmit={(event) => void handleSave(event, item)}>
                          <input className="item-edit-input" value={editText} maxLength={MAX_ITEM_TEXT_LENGTH} onChange={(event) => setEditText(event.target.value)} aria-label="Task text" disabled={busyId === item.id} autoFocus />
                          <input className="due-date-input" type="date" value={editDate} onChange={(event) => setEditDate(event.target.value)} aria-label="Due date" disabled={busyId === item.id} />
                          <button type="submit" className="item-icon-btn is-save" aria-label="Save task" disabled={busyId === item.id}><Check size={15} /></button>
                          <button type="button" className="item-icon-btn" aria-label="Cancel edit" onClick={() => setEditingId(null)} disabled={busyId === item.id}><X size={15} /></button>
                        </form>
                      ) : (
                        <>
                          <div className="date-task-main">
                            <span className="task-text">{item.text}</span>
                            <span className="date-task-meta">
                              {list && <button type="button" onClick={() => onOpenList(list.id)}>{list.name}</button>}
                              {item.due_date && <span className="due-badge"><CalendarDays size={12} />{formatDueDate(item.due_date)}</span>}
                            </span>
                          </div>
                          <div className="item-row-actions">
                            <button type="button" className="item-icon-btn" aria-label={`Edit ${item.text}`} title="Edit" onClick={() => { setEditingId(item.id); setEditText(item.text); setEditDate(item.due_date ?? '') }} disabled={Boolean(busyId)}><Pencil size={14} /></button>
                            <button type="button" className="item-icon-btn is-danger" aria-label={`Delete ${item.text}`} title="Delete" onClick={() => void handleDelete(item)} disabled={Boolean(busyId)}><Trash2 size={14} /></button>
                          </div>
                        </>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>
      )}

      <form className="date-add-form" onSubmit={(event) => void handleAdd(event)}>
        <span className="date-add-plus"><Plus size={18} /></span>
        <input className="date-add-text" value={newText} onChange={(event) => setNewText(event.target.value)} placeholder="Add a task…" aria-label="New task" maxLength={MAX_ITEM_TEXT_LENGTH} disabled={adding || lists.length === 0} />
        <label className="date-add-control"><CalendarDays size={15} /><input type="date" value={newDate} onChange={(event) => setNewDate(event.target.value)} aria-label="Task due date" disabled={adding || lists.length === 0} /></label>
        <label className="date-add-control list-picker"><Circle size={14} /><select value={newListId} onChange={(event) => setNewListId(event.target.value)} aria-label="Destination list" disabled={adding || lists.length === 0}>
          {lists.map((list) => <option value={list.id} key={list.id}>{list.name}</option>)}
        </select><ChevronDown size={14} /></label>
        <button type="submit" className="date-add-submit" disabled={adding || lists.length === 0 || !newText.trim()}>{adding ? 'Adding…' : 'Add task'}</button>
      </form>
      {lists.length === 0 && <p className="date-add-hint">Create a list first to start adding tasks.</p>}
    </section>
  )
}
