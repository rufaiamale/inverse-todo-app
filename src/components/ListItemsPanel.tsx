import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ArrowRight, Check, Pencil, Plus, RefreshCw, Trash2, X } from 'lucide-react'
import type { TodoList } from '../lib/lists'
import {
  MAX_ITEM_TEXT_LENGTH,
  createListItem,
  deleteListItem,
  fetchListItems,
  toggleListItemDone,
  updateListItemText,
  validateItemText,
  type TodoItem,
} from '../lib/items'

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
  const [adding, setAdding] = useState(false)

  const [editingItemId, setEditingItemId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')
  const [busyItemId, setBusyItemId] = useState<string | null>(null)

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
    setNewItemText('')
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
      const created = await createListItem(list.id, newItemText)
      updateItemsAndCount((prev) => [...prev, created])
      setNewItemText('')
      onSuccess('Item added.')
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

    if (editValue.trim() === item.text) {
      setEditingItemId(null)
      return
    }

    setBusyItemId(item.id)
    onError(null)
    onSuccess(null)

    try {
      const updated = await updateListItemText(item.id, editValue)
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

  const openCount = countOpen(items)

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
      ) : (
        <ul className="task-list" aria-label={`Items in ${list.name}`}>
          {items.map((item) => {
            const isBusy = busyItemId === item.id
            const isEditing = editingItemId === item.id

            return (
              <li
                key={item.id}
                className={`task-row${item.is_done ? ' is-done' : ''}${isBusy ? ' is-busy' : ''}`}
              >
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
                    <span className="task-text">{item.text}</span>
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
          type="text"
          className="add-task-input"
          placeholder="Add a task…"
          maxLength={MAX_ITEM_TEXT_LENGTH + 10}
          value={newItemText}
          onChange={(event) => setNewItemText(event.target.value)}
          disabled={adding || loading || Boolean(loadError)}
          aria-label="New task text"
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
