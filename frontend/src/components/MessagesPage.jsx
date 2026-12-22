import { useEffect, useState } from 'react'
import {
  listConversations,
  notifyUnreadChanged,
} from '../services/conversationService.js'
import Conversation from './Conversation.jsx'
import { formatLastActivity, formatUnreadCount } from './messagesViewState.js'
import Alert from './ui/Alert.jsx'
import Button from './ui/Button.jsx'
import Card from './ui/Card.jsx'
import Spinner from './ui/Spinner.jsx'
import './MessagesPage.css'

const defaultService = { listConversations }

/**
 * The conversation list for both roles (PO decisions E1, E3, E4): the
 * counterpart's name, the product name when there is one, the last activity
 * and the unread count; no message preview. The list updates only when it
 * is opened or refreshed (no polling). Exporters reply in conversations that
 * importers started; they cannot start one (E2).
 */
function MessagesPage({ role, userName, service = defaultService }) {
  const [conversations, setConversations] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [openConversation, setOpenConversation] = useState(null)
  const currentRole = role === 'Exporter' ? 'exporter' : 'importer'

  function reload() {
    setIsLoading(true)
    setErrorMessage('')
    setLoadAttempt((attempt) => attempt + 1)
  }

  useEffect(() => {
    if (openConversation) return () => {}
    let cancelled = false

    service.listConversations()
      .then((items) => {
        if (cancelled) return
        setConversations(items)
        // Keep the total badge in step with the list just loaded.
        notifyUnreadChanged()
      })
      .catch((error) => {
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error && error.message
              ? error.message
              : 'Could not load your conversations. Please try again.',
          )
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [loadAttempt, openConversation, service])

  if (openConversation) {
    return (
      <Conversation
        conversationId={openConversation.id}
        counterpartName={openConversation.counterpart_name}
        currentUserName={userName}
        productName={openConversation.product_name || undefined}
        currentRole={currentRole}
        onBack={() => {
          setIsLoading(true)
          setOpenConversation(null)
        }}
      />
    )
  }

  const emptyText = currentRole === 'exporter'
    ? 'No conversations yet. When an importer contacts you, the conversation appears here.'
    : 'No conversations yet. Open a product and choose Contact Exporter to start one.'

  return (
    <section className="messages-page" aria-labelledby="messages-title">
      <header className="messages-page__header">
        <div>
          <h1 id="messages-title">Messages</h1>
          <p>Your conversations, most recent activity first.</p>
        </div>
        <Button type="button" variant="outline" size="small" onClick={reload} disabled={isLoading}>
          {isLoading ? 'Refreshing...' : 'Refresh'}
        </Button>
      </header>

      {errorMessage && (
        <Alert variant="error" className="messages-page__error">
          {errorMessage}
        </Alert>
      )}

      {isLoading && conversations.length === 0 && !errorMessage ? (
        <Card className="messages-page__state"><Spinner label="Loading conversations" /></Card>
      ) : !errorMessage && conversations.length === 0 ? (
        <Card className="messages-page__state"><p>{emptyText}</p></Card>
      ) : conversations.length > 0 && (
        <ul className="messages-page__list" aria-label="Conversations">
          {conversations.map((conversation) => {
            const unread = formatUnreadCount(conversation.unread_count)
            const activity = formatLastActivity(conversation.last_activity_at)
            return (
              <li key={conversation.id}>
                <button
                  type="button"
                  className={`messages-page__item${unread ? ' messages-page__item--unread' : ''}`}
                  onClick={() => setOpenConversation(conversation)}
                  aria-label={[
                    `Open conversation with ${conversation.counterpart_name}`,
                    conversation.product_name ? `about ${conversation.product_name}` : '',
                    unread ? `${conversation.unread_count} unread` : '',
                  ].filter(Boolean).join(', ')}
                >
                  <span className="messages-page__avatar" aria-hidden="true">
                    {(conversation.counterpart_name || '?').charAt(0).toLocaleUpperCase()}
                  </span>
                  <span className="messages-page__copy">
                    <strong>{conversation.counterpart_name}</strong>
                    <span>{conversation.product_name || 'General conversation'}</span>
                  </span>
                  <span className="messages-page__meta">
                    {activity && (
                      <time dateTime={conversation.last_activity_at}>{activity}</time>
                    )}
                    {unread && <span className="messages-page__unread">{unread}</span>}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export default MessagesPage
