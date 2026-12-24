import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import {
  Check,
  CalendarDays,
  CalendarRange,
  FolderOpen,
  ListTodo,
  Menu,
  Pencil,
  Plus,
  RefreshCw,
  Share2,
  Trash2,
  X,
} from 'lucide-react'
import { ListItemsPanel } from './ListItemsPanel'
import { DateItemsPanel } from './DateItemsPanel'
import { createSignedProfilePhotoUrl } from '../lib/profilePhotos'
import {
  MAX_LIST_NAME_LENGTH,
  createUserList,
  deleteUserList,
  fetchListShares,
  fetchUserLists,
  removeListShare,
  renameUserList,
  shareListWithEmail,
  validateListName,
  validateShareEmail,
  type ListShare,
  type TodoList,
} from '../lib/lists'

interface ListsWorkspaceProps {
  userId: string
}

export function ListsWorkspace({ userId }: ListsWorkspaceProps) {
  const [activeView, setActiveView] = useState<'today' | 'upcoming' | 'list'>('today')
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
  const [showSharePanel, setShowSharePanel] = useState(false)
  const [shares, setShares] = useState<ListShare[]>([])
  const [shareAvatarUrls, setShareAvatarUrls] = useState<Record<string, string>>({})
  const [ownerAvatarUrl, setOwnerAvatarUrl] = useState<string | null>(null)
  const [shareEmail, setShareEmail] = useState('')
  const [shareBusy, setShareBusy] = useState(false)
  const [shareLoading, setShareLoading] = useState(false)
  const [mobileListsOpen, setMobileListsOpen] = useState(false)

  const createInputRef = useRef<HTMLInputElement>(null)
  const mobileSidebarToggleRef = useRef<HTMLButtonElement>(null)
  const mobileSidebarRef = useRef<HTMLElement>(null)
  const mobileSidebarCloseRef = useRef<HTMLButtonElement>(null)
  const createTriggerRef = useRef<HTMLButtonElement>(null)
  const renameTriggerRef = useRef<HTMLButtonElement>(null)
  const deleteTriggerRef = useRef<HTMLButtonElement>(null)
  const cancelDeleteRef = useRef<HTMLButtonElement>(null)

  const loadLists = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const fetched = await fetchUserLists()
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

  useEffect(() => {
    if (!mobileListsOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    mobileSidebarCloseRef.current?.focus()
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileListsOpen(false)
      } else if (event.key === 'Tab' && mobileSidebarRef.current) {
        const focusables = mobileSidebarRef.current.querySelectorAll<HTMLElement>(
          'button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])',
        )
        if (!focusables.length) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
      mobileSidebarToggleRef.current?.focus()
    }
  }, [mobileListsOpen])

  const handleOpenCountChange = useCallback((listId: string, openCount: number) => {
    setLists((prev) =>
      prev.map((list) => (list.id === listId ? { ...list, open_count: openCount } : list)),
    )
  }, [])

  const handleOpenCountDelta = useCallback((listId: string, delta: number) => {
    setLists((prev) => prev.map((list) => list.id === listId
      ? { ...list, open_count: Math.max(0, list.open_count + delta) }
      : list))
  }, [])

  useEffect(() => {
    void loadLists()
  }, [loadLists])

  const selectedList = lists.find((list) => list.id === selectedListId) ?? null
  const isListOwner = selectedList?.user_id === userId

  useEffect(() => {
    let cancelled = false
    setOwnerAvatarUrl(null)
    if (!selectedList || isListOwner) return
    void createSignedProfilePhotoUrl(selectedList.user_id).then((url) => {
      if (!cancelled) setOwnerAvatarUrl(url)
    }).catch(() => {
      if (!cancelled) setOwnerAvatarUrl(null)
    })
    return () => { cancelled = true }
  }, [selectedList?.id, selectedList?.user_id, isListOwner])

  const loadSharesAndAvatars = async (listId: string) => {
    const nextShares = await fetchListShares(listId)
    setShares(nextShares)
    const entries = await Promise.all(nextShares.map(async (share) => {
      try {
        return [share.shared_with_user_id, await createSignedProfilePhotoUrl(share.shared_with_user_id)] as const
      } catch {
        return [share.shared_with_user_id, null] as const
      }
    }))
    setShareAvatarUrls(Object.fromEntries(entries.filter((entry): entry is readonly [string, string] => Boolean(entry[1]))))
  }

  const handleSelectList = (listId: string) => {
    setActiveView('list')
    setSelectedListId(listId)
    setIsRenaming(false)
    setConfirmingDelete(false)
    setActionError(null)
    setStatusMessage(null)
    setShowSharePanel(false)
    setShares([])
    setShareAvatarUrls({})
    setMobileListsOpen(false)
  }

  const handleSelectDateView = (view: 'today' | 'upcoming') => {
    setActiveView(view)
    setIsRenaming(false)
    setConfirmingDelete(false)
    setActionError(null)
    setStatusMessage(null)
    setShowSharePanel(false)
    setMobileListsOpen(false)
  }

  const openSharePanel = async () => {
    if (!selectedList || !isListOwner) return
    setShowSharePanel((open) => !open)
    setActionError(null)
    setStatusMessage(null)
    if (showSharePanel) return
    setShareLoading(true)
    try {
      await loadSharesAndAvatars(selectedList.id)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not load collaborators.')
    } finally {
      setShareLoading(false)
    }
  }

  const handleShareSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedList || !isListOwner || shareBusy) return
    const validationError = validateShareEmail(shareEmail)
    if (validationError) {
      setActionError(validationError)
      return
    }
    setShareBusy(true)
    setActionError(null)
    try {
      await shareListWithEmail(selectedList.id, shareEmail)
      setShareEmail('')
      await loadSharesAndAvatars(selectedList.id)
      setStatusMessage('List shared successfully.')
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not share this list.')
    } finally {
      setShareBusy(false)
    }
  }

  const handleRemoveShare = async (share: ListShare) => {
    if (!selectedList || !isListOwner || shareBusy) return
    setShareBusy(true)
    setActionError(null)
    try {
      await removeListShare(selectedList.id, share.shared_with_user_id)
      setShares((current) => current.filter((entry) => entry.id !== share.id))
      setShareAvatarUrls((current) => {
        const next = { ...current }
        delete next[share.shared_with_user_id]
        return next
      })
      setStatusMessage(`Removed access for ${share.shared_with_email}.`)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not remove this collaborator.')
    } finally {
      setShareBusy(false)
    }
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
      setMobileListsOpen(false)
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
      <button
        ref={mobileSidebarToggleRef}
        type="button"
        className="mobile-sidebar-toggle"
        aria-expanded={mobileListsOpen}
        aria-controls="lists-sidebar"
        onClick={() => setMobileListsOpen(true)}
      >
        <Menu size={17} />
        <span>Menu</span>
        <span className="mobile-sidebar-current">{activeView === 'today' ? 'Today' : activeView === 'upcoming' ? 'Upcoming' : selectedList?.name ?? 'Your lists'}</span>
      </button>
      {mobileListsOpen && (
        <button
          type="button"
          className="mobile-sidebar-backdrop"
          aria-label="Close lists sidebar"
          onClick={() => setMobileListsOpen(false)}
        />
      )}
      <aside
        ref={mobileSidebarRef}
        id="lists-sidebar"
        className={`sidebar${mobileListsOpen ? ' is-mobile-open' : ''}`}
        role={mobileListsOpen ? 'dialog' : undefined}
        aria-modal={mobileListsOpen ? true : undefined}
        aria-label="Lists"
      >
        <div className="sidebar-heading">
          <span>Navigate</span>
          <button
            ref={mobileSidebarCloseRef}
            type="button"
            className="mobile-sidebar-close"
            aria-label="Close lists sidebar"
            onClick={() => setMobileListsOpen(false)}
          >
            <X size={18} />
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

        <nav className="primary-nav" aria-label="Task views">
          <button type="button" className={`primary-nav-btn${activeView === 'today' ? ' active' : ''}`} aria-current={activeView === 'today' ? 'page' : undefined} onClick={() => handleSelectDateView('today')}>
            <CalendarDays size={17} /><span>Today</span>
          </button>
          <button type="button" className={`primary-nav-btn${activeView === 'upcoming' ? ' active' : ''}`} aria-current={activeView === 'upcoming' ? 'page' : undefined} onClick={() => handleSelectDateView('upcoming')}>
            <CalendarRange size={17} /><span>Upcoming</span>
          </button>
        </nav>
        <div className="sidebar-heading list-sidebar-heading">
          <span>My lists</span>
          <span className="list-total">{lists.length}</span>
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
        <div className="sidebar-lists" role="navigation" aria-label="Your lists">
          {loading ? (
            <p className="sidebar-empty-hint">Loading lists…</p>
          ) : lists.length === 0 ? (
            <p className="sidebar-empty-hint">No lists yet. Create one to get started.</p>
          ) : (
            lists.map((list) => {
              const isActive = activeView === 'list' && list.id === selectedList?.id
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
                  {list.user_id !== userId && <span className="shared-badge">Shared</span>}
                  <span className="list-count" title={`${list.open_count} open items`}>
                    {list.open_count}
                  </span>
                </button>
              )
            })
          )}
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
        ) : activeView !== 'list' ? (
          <DateItemsPanel
            view={activeView}
            lists={lists}
            onOpenCountDelta={handleOpenCountDelta}
            onOpenList={handleSelectList}
            onError={setActionError}
            onSuccess={setStatusMessage}
          />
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
                  <div className="list-title-line">
                    {!isListOwner && (
                      <span className="shared-owner-avatar" title="List owner" aria-label="List owner">
                        {ownerAvatarUrl ? <img className="avatar-image" src={ownerAvatarUrl} alt="" onError={() => setOwnerAvatarUrl(null)} /> : <ListTodo size={17} aria-hidden="true" />}
                      </span>
                    )}
                    <h1 id="page-title">
                      {selectedList.name}
                      <span className="title-period">.</span>
                    </h1>
                  </div>
                )}

                <div className="list-actions-bar">
                  {isListOwner && !isRenaming && (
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
                  {isListOwner && (
                    <button
                      type="button"
                      className="list-action-btn"
                      onClick={() => void openSharePanel()}
                      aria-expanded={showSharePanel}
                      aria-controls="list-share-panel"
                      disabled={deleting}
                    >
                      <Share2 size={13} />
                      <span>{showSharePanel ? 'Close sharing' : 'Share'}</span>
                    </button>
                  )}
                  {isListOwner && (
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
                  )}
                </div>
              </div>

              <div className="progress-card" aria-label="Open items count">
                <div className="progress-ring">
                  <span>{selectedList.open_count}</span>
                </div>
                <span>{selectedList.open_count === 0 ? 'ALL CLEAR' : 'OPEN'}</span>
              </div>
            </div>

            {showSharePanel && isListOwner && (
              <section
                id="list-share-panel"
                className="share-panel"
                aria-labelledby="share-panel-title"
              >
                <div className="share-panel-heading">
                  <div>
                    <h2 id="share-panel-title">Share this list</h2>
                    <p>Invite someone with an existing Inverse Tasks account.</p>
                  </div>
                </div>
                <form className="share-form" onSubmit={handleShareSubmit} noValidate>
                  <label className="sr-only" htmlFor="share-email">Collaborator email</label>
                  <input
                    id="share-email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@example.com"
                    value={shareEmail}
                    onChange={(event) => setShareEmail(event.target.value)}
                    disabled={shareBusy}
                  />
                  <button type="submit" className="btn-primary-sm" disabled={shareBusy}>
                    {shareBusy ? 'Saving…' : 'Invite'}
                  </button>
                </form>
                <div className="share-list" aria-live="polite">
                  <h3>People with access</h3>
                  {shareLoading ? (
                    <p className="share-empty">Loading collaborators…</p>
                  ) : shares.length === 0 ? (
                    <p className="share-empty">Only you can access this list right now.</p>
                  ) : (
                    shares.map((share) => (
                      <div className="share-person" key={share.id}>
                        <span className="share-person-identity">
                          <span className="share-person-avatar" aria-hidden="true">
                            {shareAvatarUrls[share.shared_with_user_id]
                              ? <img className="avatar-image" src={shareAvatarUrls[share.shared_with_user_id]} alt="" onError={() => setShareAvatarUrls((current) => { const next = { ...current }; delete next[share.shared_with_user_id]; return next })} />
                              : share.shared_with_email.charAt(0).toUpperCase()}
                          </span>
                          <span>{share.shared_with_email}</span>
                        </span>
                        <button
                          type="button"
                          className="btn-ghost-sm"
                          onClick={() => void handleRemoveShare(share)}
                          disabled={shareBusy}
                          aria-label={`Remove ${share.shared_with_email}`}
                        >
                          Remove
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </section>
            )}

            {!isListOwner && <p className="collaborator-note">You have access to this shared list.</p>}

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
