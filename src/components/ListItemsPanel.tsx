import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  Calendar,
  Check,
  GripVertical,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react'
import type { TodoList } from '../lib/lists'
import {
  MAX_ITEM_TEXT_LENGTH,
  createListItem,
  deleteCompletedListItems,
  deleteListItem,
  fetchListItems,
  formatDueDate,
  isItemOverdue,
  reorderListItems,
  toggleListItemDone,
  updateListItem,
  validateItemText,
  type TodoItem,
} from '../lib/items'

type ItemFilter = 'all' | 'open' | 'done'

interface ListItemsPanelProps {
  list: TodoList
  onOpenCountChange: (listId: string, openCount: number) => void
  onError: (message: string | null) => void
  onSuccess: (message: string | null) => void
}

function countOpen(items: TodoItem[]): number {
  return items.filter((item) => !item.is_done).length
}

export function ListItemsPanel({
  list,
  onOpenCountChange,
  onError,
  onSuccess,
}: ListItemsPanelProps) {
  const [items, setItems] = useState<TodoItem[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [newItemText, setNewItemText] = useState('')
  const [newItemDueDate, setNewItemDueDate] = useState('')
  const [adding, setAdding] = useState(false)

  const [editingItemId, setEditingItemId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')
  const [editDueDate, setEditDueDate] = useState('')
  const [busyItemId, setBusyItemId] = useState<string | null>(null)
  const [filter, setFilter] = useState<ItemFilter>('all')
  const [clearingCompleted, setClearingCompleted] = useState(false)
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null)
  const [dragOverItemId, setDragOverItemId] = useState<string | null>(null)
  const [reordering, setReordering] = useState(false)
  const addInputRef = useRef<HTMLInputElement>(null)

  const loadItems = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const fetched = await fetchListItems(list.id)
      setItems(fetched)
      onOpenCountChange(list.id, countOpen(fetched))
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : 'Could not load items for this list.',
      )
    } finally {
      setLoading(false)
    }
  }, [list.id, onOpenCountChange])

  useEffect(() => {
    setEditingItemId(null)
    setEditValue('')
    setEditDueDate('')
    setNewItemText('')
    setNewItemDueDate('')
    setFilter('all')
    void loadItems()
  }, [loadItems])

  const updateItemsAndCount = (updater: (prev: TodoItem[]) => TodoItem[]) => {
    setItems((prev) => {
      const next = updater(prev)
      onOpenCountChange(list.id, countOpen(next))
      return next
    })
  }

  const handleAddItem = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (adding) return

    const validationError = validateItemText(newItemText)
    if (validationError) {
      onError(validationError)
      onSuccess(null)
      return
    }

    setAdding(true)
    onError(null)
    onSuccess(null)

    try {
      const nextPosition =
        items.length === 0
          ? 0
          : Math.max(...items.map((item) => item.position ?? 0)) + 1
      const created = await createListItem(
        list.id,
        newItemText,
        newItemDueDate || null,
        nextPosition,
      )
      updateItemsAndCount((prev) => [...prev, created])
      setNewItemText('')
      setNewItemDueDate('')
      onSuccess('Item added.')
      setTimeout(() => addInputRef.current?.focus(), 0)
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not add the item.')
    } finally {
      setAdding(false)
    }
  }

  const handleToggleItem = async (item: TodoItem) => {
    if (busyItemId) return

    setBusyItemId(item.id)
    onError(null)
    onSuccess(null)

    try {
      const updated = await toggleListItemDone(item.id, !item.is_done)
      updateItemsAndCount((prev) =>
        prev.map((entry) => (entry.id === updated.id ? updated : entry)),
      )
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not update item status.')
    } finally {
      setBusyItemId(null)
    }
  }

  const startEditing = (item: TodoItem) => {
    setEditingItemId(item.id)
    setEditValue(item.text)
    setEditDueDate(item.due_date ?? '')
    onError(null)
    onSuccess(null)
  }

  const handleEditSubmit = async (event: FormEvent<HTMLFormElement>, item: TodoItem) => {
    event.preventDefault()
    if (busyItemId) return

    const validationError = validateItemText(editValue)
    if (validationError) {
      onError(validationError)
      onSuccess(null)
      return
    }

    const nextDueDate = editDueDate.trim() || null
    if (editValue.trim() === item.text && nextDueDate === (item.due_date ?? null)) {
      setEditingItemId(null)
      return
    }

    setBusyItemId(item.id)
    onError(null)
    onSuccess(null)

    try {
      const updated = await updateListItem(item.id, editValue, nextDueDate)
      updateItemsAndCount((prev) =>
        prev.map((entry) => (entry.id === updated.id ? updated : entry)),
      )
      setEditingItemId(null)
      onSuccess('Item updated.')
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not update the item.')
    } finally {
      setBusyItemId(null)
    }
  }

  const handleDeleteItem = async (item: TodoItem) => {
    if (busyItemId) return

    setBusyItemId(item.id)
    onError(null)
    onSuccess(null)

    try {
      await deleteListItem(item.id)
      updateItemsAndCount((prev) => prev.filter((entry) => entry.id !== item.id))
      if (editingItemId === item.id) {
        setEditingItemId(null)
      }
      onSuccess('Item deleted.')
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not delete the item.')
    } finally {
      setBusyItemId(null)
    }
  }

  const handleClearCompleted = async () => {
    if (clearingCompleted || busyItemId || completedCount === 0) return

    setClearingCompleted(true)
    onError(null)
    onSuccess(null)

    try {
      await deleteCompletedListItems(list.id)
      updateItemsAndCount((prev) => prev.filter((entry) => !entry.is_done))
      if (editingItemId) {
        const editedItem = items.find((entry) => entry.id === editingItemId)
        if (editedItem?.is_done) {
          setEditingItemId(null)
        }
      }
      onSuccess('Cleared completed items.')
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not clear completed items.')
    } finally {
      setClearingCompleted(false)
    }
  }

  const moveItemOrder = async (fromIndex: number, toIndex: number) => {
    if (
      reordering ||
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= items.length ||
      toIndex >= items.length
    ) {
      return
    }

    const previous = items
    const reordered = [...items]
    const [moved] = reordered.splice(fromIndex, 1)
    reordered.splice(toIndex, 0, moved)

    const withPositions = reordered.map((entry, idx) => ({
      ...entry,
      position: idx,
    }))

    setItems(withPositions)
    setReordering(true)
    onError(null)

    try {
      await reorderListItems(
        withPositions.map((entry) => ({ id: entry.id, position: entry.position })),
      )
    } catch (error) {
      setItems(previous)
      onError(error instanceof Error ? error.message : 'Could not save the new item order.')
    } finally {
      setReordering(false)
    }
  }

  const openCount = countOpen(items)
  const completedCount = items.length - openCount
  const filteredItems = items.filter((item) => {
    if (filter === 'open') return !item.is_done
    if (filter === 'done') return item.is_done
    return true
  })

  return (
    <div className="task-card">
      <div className="section-heading">
        <div>
          <h2>Tasks</h2>
          <span className="task-caption">
            {items.length === 0
              ? 'Nothing here yet'
              : `${items.length} total · ${items.length - openCount} completed`}
          </span>
        </div>
        <span className="task-total">{openCount} TO DO</span>
      </div>

      {!loading && !loadError && items.length > 0 && (
        <div className="items-toolbar">
          <div className="filter-tabs" role="tablist" aria-label="Filter items">
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'all'}
              className={`filter-tab${filter === 'all' ? ' is-active' : ''}`}
              onClick={() => setFilter('all')}
            >
              All ({items.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'open'}
              className={`filter-tab${filter === 'open' ? ' is-active' : ''}`}
              onClick={() => setFilter('open')}
            >
              Open ({openCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'done'}
              className={`filter-tab${filter === 'done' ? ' is-active' : ''}`}
              onClick={() => setFilter('done')}
            >
              Done ({completedCount})
            </button>
          </div>

          {completedCount > 0 && (
            <button
              type="button"
              className="clear-completed-btn"
              onClick={() => void handleClearCompleted()}
              disabled={clearingCompleted || Boolean(busyItemId)}
            >
              {clearingCompleted ? 'Clearing…' : 'Clear completed'}
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="items-state" aria-busy="true" aria-live="polite">
          Loading items…
        </div>
      ) : loadError ? (
        <div className="items-state" role="alert">
          <p className="items-error-text">{loadError}</p>
          <button
            type="button"
            className="btn-primary-sm"
            onClick={() => void loadItems()}
          >
            <RefreshCw size={13} />
            <span>Retry</span>
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="items-state">
          No items in this list yet. Add your first task below.
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="items-state">
          {filter === 'open'
            ? "No open tasks — you're all caught up."
            : 'No completed tasks yet.'}
        </div>
      ) : (
        <ul className="task-list" aria-label={`Items in ${list.name}`}>
          {filteredItems.map((item, index) => {
            const isBusy = busyItemId === item.id
            const isEditing = editingItemId === item.id
            const canReorder =
              filter === 'all' &&
              filteredItems.length > 1 &&
              !editingItemId &&
              !busyItemId &&
              !reordering

            return (
              <li
                key={item.id}
                className={`task-row${item.is_done ? ' is-done' : ''}${isBusy ? ' is-busy' : ''}${draggedItemId === item.id ? ' is-dragging' : ''}${dragOverItemId === item.id ? ' is-drag-over' : ''}`}
                draggable={canReorder}
                onDragStart={(event) => {
                  if (!canReorder) return
                  setDraggedItemId(item.id)
                  event.dataTransfer.effectAllowed = 'move'
                  event.dataTransfer.setData('text/plain', item.id)
                }}
                onDragOver={(event) => {
                  if (!canReorder || !draggedItemId || draggedItemId === item.id) return
                  event.preventDefault()
                  event.dataTransfer.dropEffect = 'move'
                  if (dragOverItemId !== item.id) {
                    setDragOverItemId(item.id)
                  }
                }}
                onDragLeave={() => {
                  if (dragOverItemId === item.id) {
                    setDragOverItemId(null)
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault()
                  const sourceId = draggedItemId || event.dataTransfer.getData('text/plain')
                  setDraggedItemId(null)
                  setDragOverItemId(null)
                  if (!canReorder || !sourceId || sourceId === item.id) return
                  const fromIndex = items.findIndex((entry) => entry.id === sourceId)
                  const toIndex = items.findIndex((entry) => entry.id === item.id)
                  void moveItemOrder(fromIndex, toIndex)
                }}
                onDragEnd={() => {
                  setDraggedItemId(null)
                  setDragOverItemId(null)
                }}
              >
                {filter === 'all' && filteredItems.length > 1 && !isEditing && (
                  <button
                    type="button"
                    className="drag-handle-btn"
                    aria-label={`Reorder "${item.text}". Use Up and Down arrow keys.`}
                    title="Drag to reorder, or use Up/Down arrow keys"
                    disabled={Boolean(busyItemId) || reordering || Boolean(editingItemId)}
                    onKeyDown={(event) => {
                      if (event.key === 'ArrowUp') {
                        event.preventDefault()
                        void moveItemOrder(index, index - 1)
                      } else if (event.key === 'ArrowDown') {
                        event.preventDefault()
                        void moveItemOrder(index, index + 1)
                      }
                    }}
                  >
                    <GripVertical size={14} aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  className="task-check-btn"
                  aria-label={
                    item.is_done
                      ? `Reopen "${item.text}"`
                      : `Mark "${item.text}" as done`
                  }
                  aria-pressed={item.is_done}
                  onClick={() => void handleToggleItem(item)}
                  disabled={Boolean(busyItemId)}
                >
                  <span className="task-check" aria-hidden="true">
                    {item.is_done && <Check size={13} strokeWidth={2.5} />}
                  </span>
                </button>

                {isEditing ? (
                  <form
                    className="item-edit-form"
                    onSubmit={(event) => void handleEditSubmit(event, item)}
                    noValidate
                  >
                    <input
                      type="text"
                      className="item-edit-input"
                      value={editValue}
                      maxLength={MAX_ITEM_TEXT_LENGTH + 10}
                      onChange={(event) => setEditValue(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Escape') {
                          setEditingItemId(null)
                        }
                      }}
                      disabled={isBusy}
                      aria-label="Edit item text"
                      autoFocus
                    />
                    <input
                      type="date"
                      className="due-date-input is-inline"
                      value={editDueDate}
                      onChange={(event) => setEditDueDate(event.target.value)}
                      disabled={isBusy}
                      aria-label="Edit due date"
                    />
                    <div className="item-edit-actions">
                      <button
                        type="submit"
                        className="item-icon-btn is-save"
                        aria-label="Save item"
                        title="Save"
                        disabled={isBusy}
                      >
                        <Check size={14} />
                      </button>
                      <button
                        type="button"
                        className="item-icon-btn"
                        aria-label="Cancel editing"
                        title="Cancel"
                        onClick={() => setEditingItemId(null)}
                        disabled={isBusy}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="task-main">
                      <span className="task-text">{item.text}</span>
                      {item.due_date && (
                        <span
                          className={`due-badge${isItemOverdue(item) ? ' is-overdue' : ''}`}
                        >
                          <Calendar size={11} aria-hidden="true" />
                          <span>
                            {isItemOverdue(item) ? 'Overdue · ' : ''}
                            {formatDueDate(item.due_date)}
                          </span>
                        </span>
                      )}
                    </div>
                    <div className="item-row-actions">
                      <button
                        type="button"
                        className="item-icon-btn"
                        aria-label={`Edit "${item.text}"`}
                        title="Edit"
                        onClick={() => startEditing(item)}
                        disabled={Boolean(busyItemId)}
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        className="item-icon-btn is-danger"
                        aria-label={`Delete "${item.text}"`}
                        title="Delete"
                        onClick={() => void handleDeleteItem(item)}
                        disabled={Boolean(busyItemId)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <form className="add-task-form" onSubmit={handleAddItem} noValidate>
        <span className="add-plus" aria-hidden="true">
          <Plus size={16} />
        </span>
        <input
          ref={addInputRef}
          type="text"
          className="add-task-input"
          placeholder="Add a task…"
          maxLength={MAX_ITEM_TEXT_LENGTH + 10}
          value={newItemText}
          onChange={(event) => setNewItemText(event.target.value)}
          disabled={adding || loading || Boolean(loadError)}
          aria-label="New task text"
        />
        <input
          type="date"
          className="due-date-input"
          value={newItemDueDate}
          onChange={(event) => setNewItemDueDate(event.target.value)}
          disabled={adding || loading || Boolean(loadError)}
          aria-label="Due date (optional)"
          title="Due date (optional)"
        />
        <button
          type="submit"
          className="add-task-submit"
          aria-label={adding ? 'Adding task' : 'Add task'}
          disabled={adding || loading || Boolean(loadError)}
        >
          <ArrowRight size={16} />
        </button>
      </form>
    </div>
  )
}
