import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import {
  Check,
  FolderOpen,
  ListTodo,
  Pencil,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { ListItemsPanel } from './ListItemsPanel'
import {
  MAX_LIST_NAME_LENGTH,
  createUserList,
  deleteUserList,
  fetchUserLists,
  renameUserList,
  validateListName,
  type TodoList,
} from '../lib/lists'

interface ListsWorkspaceProps {
  userId: string
  userEmail: string
}

export function ListsWorkspace({ userId, userEmail }: ListsWorkspaceProps) {
  const [lists, setLists] = useState<TodoList[]>([])
  const [selectedListId, setSelectedListId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [newListName, setNewListName] = useState('')
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [creating, setCreating] = useState(false)

  const [isRenaming, setIsRenaming] = useState(false)
  const [renameValue, setRenameValue] = useState('')
  const [renaming, setRenaming] = useState(false)

  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const [actionError, setActionError] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  const createInputRef = useRef<HTMLInputElement>(null)
  const createTriggerRef = useRef<HTMLButtonElement>(null)
  const renameTriggerRef = useRef<HTMLButtonElement>(null)
  const deleteTriggerRef = useRef<HTMLButtonElement>(null)
  const cancelDeleteRef = useRef<HTMLButtonElement>(null)

  const loadLists = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const fetched = await fetchUserLists(userId)
      setLists(fetched)
      setSelectedListId((current) => {
        if (current && fetched.some((list) => list.id === current)) {
          return current
        }
        return fetched[0]?.id ?? null
      })
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Could not load your lists.')
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    if (confirmingDelete) {
      cancelDeleteRef.current?.focus()
    }
  }, [confirmingDelete])

  const handleOpenCountChange = useCallback((listId: string, openCount: number) => {
    setLists((prev) =>
      prev.map((list) => (list.id === listId ? { ...list, open_count: openCount } : list)),
    )
  }, [])

  useEffect(() => {
    void loadLists()
  }, [loadLists])

  const selectedList = lists.find((list) => list.id === selectedListId) ?? null

  const handleSelectList = (listId: string) => {
    setSelectedListId(listId)
    setIsRenaming(false)
    setConfirmingDelete(false)
    setActionError(null)
    setStatusMessage(null)
  }

  const openCreateForm = () => {
    setShowCreateForm(true)
    setActionError(null)
    setTimeout(() => createInputRef.current?.focus(), 0)
  }

  const handleCreateList = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (creating) return

    const validationError = validateListName(newListName)
    if (validationError) {
      setActionError(validationError)
      setStatusMessage(null)
      return
    }

    setCreating(true)
    setActionError(null)
    setStatusMessage(null)

    try {
      const created = await createUserList(userId, newListName)
      setLists((prev) => [...prev, created])
      setSelectedListId(created.id)
      setNewListName('')
      setShowCreateForm(false)
      setIsRenaming(false)
      setConfirmingDelete(false)
      setStatusMessage(`Created "${created.name}".`)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not create the list.')
    } finally {
      setCreating(false)
    }
  }

  const startRename = () => {
    if (!selectedList) return
    setRenameValue(selectedList.name)
    setIsRenaming(true)
    setConfirmingDelete(false)
    setActionError(null)
    setStatusMessage(null)
  }

  const handleRenameSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedList || renaming) return

    const validationError = validateListName(renameValue)
    if (validationError) {
      setActionError(validationError)
      setStatusMessage(null)
      return
    }

    if (renameValue.trim() === selectedList.name) {
      setIsRenaming(false)
      return
    }

    setRenaming(true)
    setActionError(null)
    setStatusMessage(null)

    try {
      const updated = await renameUserList(userId, selectedList.id, renameValue)
      setLists((prev) =>
        prev.map((list) =>
          list.id === updated.id
            ? { ...list, name: updated.name, updated_at: updated.updated_at }
            : list,
        ),
      )
      setIsRenaming(false)
      setStatusMessage(`Renamed list to "${updated.name}".`)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not rename the list.')
    } finally {
      setRenaming(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!selectedList || deleting) return

    setDeleting(true)
    setActionError(null)
    setStatusMessage(null)

    const targetId = selectedList.id
    const targetName = selectedList.name

    try {
      await deleteUserList(userId, targetId)
      setLists((prev) => {
        const remaining = prev.filter((list) => list.id !== targetId)
        setSelectedListId(remaining[0]?.id ?? null)
        return remaining
      })
      setConfirmingDelete(false)
      setIsRenaming(false)
      setStatusMessage(`Deleted "${targetName}".`)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not delete the list.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="workspace">
      <aside className="sidebar" aria-label="Lists">
        <div className="sidebar-heading">
          <span>Your space</span>
          <button
            ref={createTriggerRef}
            className="icon-button is-interactive"
            type="button"
            aria-label="Create a new list"
            title="Create a new list"
            onClick={openCreateForm}
          >
            <Plus size={17} />
          </button>
        </div>

        {showCreateForm && (
          <form className="sidebar-create-form" onSubmit={handleCreateList} noValidate>
            <input
              ref={createInputRef}
              type="text"
              className="list-name-input"
              placeholder="New list name…"
              maxLength={MAX_LIST_NAME_LENGTH + 10}
              value={newListName}
              onChange={(event) => setNewListName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  setShowCreateForm(false)
                  setNewListName('')
                  setActionError(null)
                  createTriggerRef.current?.focus()
                }
              }}
              disabled={creating}
              aria-label="New list name"
            />
            <div className="sidebar-create-actions">
              <button type="submit" className="btn-primary-sm" disabled={creating}>
                {creating ? 'Adding…' : 'Add'}
              </button>
              <button
                type="button"
                className="btn-ghost-sm"
                onClick={() => {
                  setShowCreateForm(false)
                  setNewListName('')
                  setActionError(null)
                }}
                disabled={creating}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="sidebar-lists" role="navigation" aria-label="Your lists">
          {loading ? (
            <p className="sidebar-empty-hint">Loading lists…</p>
          ) : lists.length === 0 ? (
            <p className="sidebar-empty-hint">No lists yet. Create one to get started.</p>
          ) : (
            lists.map((list) => {
              const isActive = list.id === selectedList?.id
              return (
                <button
                  key={list.id}
                  type="button"
                  className={`nav-list nav-list-btn${isActive ? ' active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => handleSelectList(list.id)}
                >
                  <span className="list-dot">
                    <ListTodo size={14} />
                  </span>
                  <span className="nav-list-name">{list.name}</span>
                  <span className="list-count" title={`${list.open_count} open items`}>
                    {list.open_count}
                  </span>
                </button>
              )
            })
          )}
        </div>

        <div className="sidebar-note">
          <span className="note-icon">
            <Sparkles size={15} />
          </span>
          <p>Signed in as {userEmail}.</p>
        </div>
      </aside>

      <section id="main-content" className="content" aria-labelledby="page-title" tabIndex={-1}>
        {actionError && (
          <div className="workspace-alert is-error" role="alert">
            <span>{actionError}</span>
            <button
              type="button"
              className="alert-dismiss"
              aria-label="Dismiss error"
              onClick={() => setActionError(null)}
            >
              <X size={14} />
            </button>
          </div>
        )}

        {statusMessage && (
          <div className="workspace-alert is-success" role="status" aria-live="polite" aria-atomic="true">
            <span>{statusMessage}</span>
            <button
              type="button"
              className="alert-dismiss"
              aria-label="Dismiss message"
              onClick={() => setStatusMessage(null)}
            >
              <X size={14} />
            </button>
          </div>
        )}

        {loading ? (
          <div className="state-card" aria-busy="true" aria-live="polite">
            <p className="state-title">Loading your lists…</p>
            <p className="state-subtitle">Fetching your saved lists from the server.</p>
          </div>
        ) : loadError ? (
          <div className="state-card" role="alert">
            <p className="state-title">Could not load your lists</p>
            <p className="state-subtitle">{loadError}</p>
            <button
              type="button"
              className="btn-primary-sm"
              onClick={() => void loadLists()}
            >
              <RefreshCw size={14} />
              <span>Try again</span>
            </button>
          </div>
        ) : !selectedList ? (
          <div className="state-card empty-lists-card">
            <span className="empty-icon" aria-hidden="true">
              <FolderOpen size={24} />
            </span>
            <h1 id="page-title" className="state-heading">
              Create your first list
            </h1>
            <p className="state-subtitle">
              Organise tasks into separate lists like Work, Personal, or Shopping.
            </p>
            <form className="empty-create-form" onSubmit={handleCreateList} noValidate>
              <input
                type="text"
                className="list-name-input"
                placeholder="e.g. Work, Groceries, Study…"
                maxLength={MAX_LIST_NAME_LENGTH + 10}
                value={newListName}
                onChange={(event) => setNewListName(event.target.value)}
                disabled={creating}
                aria-label="First list name"
              />
              <button type="submit" className="btn-primary" disabled={creating}>
                <Plus size={16} />
                <span>{creating ? 'Creating…' : 'Create list'}</span>
              </button>
            </form>
          </div>
        ) : (
          <>
            <div className="page-eyebrow">
              <span className="eyebrow-line" /> YOUR LIST
            </div>

            <div className="title-row">
              <div className="title-block">
                <p className="date-label">LIST DETAILS</p>
                {isRenaming ? (
                  <form className="rename-form" onSubmit={handleRenameSubmit} noValidate>
                    <input
                      type="text"
                      className="rename-input"
                      value={renameValue}
                      maxLength={MAX_LIST_NAME_LENGTH + 10}
                      onChange={(event) => setRenameValue(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Escape') {
                          setIsRenaming(false)
                          setActionError(null)
                          setTimeout(() => renameTriggerRef.current?.focus(), 0)
                        }
                      }}
                      disabled={renaming}
                      aria-label="List name"
                      autoFocus
                    />
                    <div className="rename-actions">
                      <button type="submit" className="btn-primary-sm" disabled={renaming}>
                        <Check size={14} />
                        <span>{renaming ? 'Saving…' : 'Save'}</span>
                      </button>
                      <button
                        type="button"
                        className="btn-ghost-sm"
                        onClick={() => {
                          setIsRenaming(false)
                          setActionError(null)
                        }}
                        disabled={renaming}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <h1 id="page-title">
                    {selectedList.name}
                    <span className="title-period">.</span>
                  </h1>
                )}

                <div className="list-actions-bar">
                  {!isRenaming && (
                    <button
                      ref={renameTriggerRef}
                      type="button"
                      className="list-action-btn"
                      onClick={startRename}
                      disabled={deleting}
                    >
                      <Pencil size={13} />
                      <span>Rename</span>
                    </button>
                  )}
                  <button
                    ref={deleteTriggerRef}
                    type="button"
                    className="list-action-btn is-danger"
                    onClick={() => {
                      setConfirmingDelete(true)
                      setIsRenaming(false)
                      setActionError(null)
                    }}
                    disabled={deleting || confirmingDelete}
                  >
                    <Trash2 size={13} />
                    <span>Delete list</span>
                  </button>
                </div>
              </div>

              <div className="progress-card" aria-label="Open items count">
                <div className="progress-ring">
                  <span>{selectedList.open_count}</span>
                </div>
                <span>{selectedList.open_count === 0 ? 'ALL CLEAR' : 'OPEN'}</span>
              </div>
            </div>

            {confirmingDelete && (
              <div
                className="delete-confirm-card"
                role="alertdialog"
                aria-modal="false"
                aria-labelledby="delete-title"
                onKeyDown={(event) => {
                  if (event.key === 'Escape' && !deleting) {
                    setConfirmingDelete(false)
                    deleteTriggerRef.current?.focus()
                  }
                }}
              >
                <div>
                  <p id="delete-title" className="delete-confirm-title">
                    Delete “{selectedList.name}”?
                  </p>
                  <p className="delete-confirm-text">
                    This permanently deletes the list and any items inside it.
                  </p>
                </div>
                <div className="delete-confirm-actions">
                  <button
                    type="button"
                    className="btn-danger-sm"
                    onClick={handleConfirmDelete}
                    disabled={deleting}
                  >
                    {deleting ? 'Deleting…' : 'Confirm delete'}
                  </button>
                  <button
                    ref={cancelDeleteRef}
                    type="button"
                    className="btn-ghost-sm"
                    onClick={() => {
                      setConfirmingDelete(false)
                      deleteTriggerRef.current?.focus()
                    }}
                    disabled={deleting}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <ListItemsPanel
              list={selectedList}
              onOpenCountChange={handleOpenCountChange}
              onError={setActionError}
              onSuccess={setStatusMessage}
            />
          </>
        )}
      </section>
    </div>
  )
}
