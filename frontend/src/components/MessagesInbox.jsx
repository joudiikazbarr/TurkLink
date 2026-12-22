import { useEffect, useMemo, useState } from 'react'
import Conversation from './Conversation.jsx'
import Icon from './Icon.jsx'
import { getConversations } from '../services/conversationService.js'
import { normalizeConversationId } from './conversationViewState.js'

function firstString(...values) {
  return values.find((value) => typeof value === 'string' && value.trim())?.trim() || ''
}

function normalizeConversation(conversation, role) {
  let id
  try {
    id = normalizeConversationId(conversation?.id)
  } catch {
    return null
  }

  const otherName = role === 'Exporter'
    ? firstString(
        conversation.importer_company_name,
        conversation.importer_name,
        conversation.other_participant_name,
        conversation.other_user_name,
        'Importer',
      )
    : firstString(
        conversation.exporter_company_name,
        conversation.company_name,
        conversation.exporter_name,
        conversation.other_participant_name,
        conversation.other_user_name,
        'Exporter',
      )

  const preview = firstString(
    conversation.latest_message_text,
    conversation.latest_message,
    conversation.last_message,
    conversation.preview,
  )
  const timestamp = firstString(
    conversation.latest_message_at,
    conversation.updated_at,
    conversation.created_at,
  )

  return {
    id,
    otherName,
    preview,
    timestamp,
    unread: Number(conversation.unread_count || conversation.unread || 0) || 0,
    productName: firstString(conversation.product_name),
  }
}

export default function MessagesInbox({ role, userName, onBack }) {
  const [conversations, setConversations] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [search, setSearch] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let cancelled = false
    getConversations()
      .then((items) => {
        if (cancelled) return
        setConversations(
          items
            .map((item) => normalizeConversation(item, role))
            .filter(Boolean),
        )
      })
      .catch((error) => {
        if (cancelled) return
        setLoadError(
          error instanceof Error
            ? error.message
            : 'Could not load conversations. Please try again.',
        )
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [role])

  const visibleConversations = useMemo(() => {
    const term = search.trim().toLocaleLowerCase()
    if (!term) return conversations
    return conversations.filter((conversation) => (
      `${conversation.otherName} ${conversation.preview} ${conversation.productName}`
        .toLocaleLowerCase()
        .includes(term)
    ))
  }, [conversations, search])

  const selected = conversations.find((conversation) => conversation.id === selectedId) || null

  function formatTimestamp(value) {
    if (!value) return ''
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return value
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(date)
  }

  return (
    <section className="messages-inbox" aria-label="Messages inbox">
      <header className="messages-inbox__header">
        <div>
          <p>TurkLink Workspace</p>
          <h1>Messages</h1>
        </div>
        <button type="button" onClick={onBack}>
          Back to Dashboard
        </button>
      </header>
      <div className="messages-inbox__panels">
        <aside className="messages-inbox__list" aria-label="Conversation list">
          <label className="messages-inbox__search">
            <Icon name="search" size={17} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search conversations"
              aria-label="Search conversations"
            />
          </label>
          {isLoading && <p className="messages-inbox__state" role="status">Loading conversations...</p>}
          {!isLoading && loadError && (
            <p className="messages-inbox__state messages-inbox__state--error" role="alert">
              {loadError}
            </p>
          )}
          {!isLoading && !loadError && visibleConversations.length === 0 && (
            <p className="messages-inbox__state">
              {search ? 'No conversations match your search.' : 'No conversations yet.'}
            </p>
          )}
          {!isLoading && !loadError && visibleConversations.length > 0 && (
            <div className="messages-inbox__items">
              {visibleConversations.map((conversation) => (
                <button
                  type="button"
                  key={conversation.id}
                  className={`messages-inbox__item ${conversation.id === selectedId ? 'active' : ''}`}
                  onClick={() => setSelectedId(conversation.id)}
                >
                  <span className="messages-inbox__avatar" aria-hidden="true">
                    {conversation.otherName.charAt(0).toLocaleUpperCase()}
                  </span>
                  <span className="messages-inbox__item-copy">
                    <span className="messages-inbox__item-heading">
                      <strong>{conversation.otherName}</strong>
                      <time>{formatTimestamp(conversation.timestamp)}</time>
                    </span>
                    <span className="messages-inbox__preview">
                      {conversation.preview || 'Open conversation'}
                    </span>
                  </span>
                  {conversation.unread > 0 && (
                    <span className="messages-inbox__unread" aria-label={`${conversation.unread} unread messages`}>
                      {conversation.unread}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </aside>
        <section className="messages-inbox__chat" aria-label="Selected conversation">
          {selected ? (
            <Conversation
              exporter={{ companyName: selected.otherName }}
              importerName={userName}
              accountName={userName}
              productName={selected.productName}
              conversationId={selected.id}
              currentRole={role === 'Exporter' ? 'exporter' : 'importer'}
              onBack={() => setSelectedId('')}
            />
          ) : (
            <div className="messages-inbox__empty-chat">
              <span><Icon name="message" size={26} /></span>
              <h2>Select a conversation</h2>
              <p>Choose a trade partner from the conversation list to view messages.</p>
            </div>
          )}
        </section>
      </div>
    </section>
  )
}
