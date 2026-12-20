import { useEffect, useRef, useState } from 'react'
import Button from './ui/Button.jsx'
import Card from './ui/Card.jsx'
import Icon from './Icon.jsx'
import {
  ALLOWED_ATTACHMENTS_TEXT,
  DOCUMENT_ACCEPT,
  IMAGE_ACCEPT,
  formatAttachmentSize,
  getAttachmentUrl,
  validateAttachment,
} from './chatAttachments.js'
import {
  getConversationMessages,
  sendConversationAttachments,
  sendConversationMessage,
} from '../services/conversationService.js'
import {
  MESSAGE_MAX_LENGTH,
  formatMessageTime,
  getConversationViewState,
  getMessageDateTime,
  getMessageDraftError,
  getMessageLength,
  mapConversationMessage,
  mapConversationMessages,
  mergeConversationMessages,
  normalizeConversationId,
  trimMessageText,
  tryStartConversationRefresh,
  finishConversationRefresh,
} from './conversationViewState.js'

function AttachmentPreview({ attachment, onRemove, disabled }) {
  const { file, kind, previewUrl } = attachment

  return (
    <li className="conversation-page__attachment">
      {kind === 'image' && previewUrl ? (
        <img className="conversation-page__attachment-image" src={previewUrl} alt={`Preview of ${file.name}`} />
      ) : (
        <span className="conversation-page__attachment-icon"><Icon name={kind === 'image' ? 'image' : 'document'} /></span>
      )}
      <span className="conversation-page__attachment-details">
        <strong title={file.name}>{file.name}</strong>
        <span>{file.name.split('.').pop().toUpperCase()} &middot; {formatAttachmentSize(file.size)}</span>
      </span>
      <button
        type="button"
        className="conversation-page__attachment-remove"
        aria-label={`Remove ${file.name}`}
        disabled={disabled}
        onClick={() => onRemove(attachment.id)}
      >
        <Icon name="close" size={16} />
      </button>
    </li>
  )
}

export function MessageAttachment({ attachment }) {
  const [failedAttachment, setFailedAttachment] = useState(null)
  const url = getAttachmentUrl(attachment?.url)
  const name = typeof attachment?.file_name === 'string' && attachment.file_name.trim()
    ? attachment.file_name
    : 'Attachment'
  const isImage = attachment?.file_type === 'image/jpeg' || attachment?.file_type === 'image/png'
  const isPdf = attachment?.file_type === 'application/pdf'

  if (!url || failedAttachment === attachment) {
    return <span className="conversation-page__message-attachment">{name} (unavailable; refresh messages to try again)</span>
  }

  if (isImage) {
    return (
      <a className="conversation-page__message-attachment" href={url} target="_blank" rel="noopener noreferrer">
        <img
          className="conversation-page__message-image"
          src={url}
          alt={name}
          onError={() => setFailedAttachment(attachment)}
        />
        <span>{name}</span>
      </a>
    )
  }

  return (
    <span className="conversation-page__message-attachment">
      <a href={url} target="_blank" rel="noopener noreferrer">{name}{isPdf ? ' (PDF)' : ''}</a>
      {isPdf && <span className="conversation-page__message-attachment-help">If unavailable, refresh messages.</span>}
    </span>
  )
}

function Conversation({
  exporter,
  importerName = 'Demo Importer',
  productName,
  conversationId,
  currentRole = 'importer',
  onBack,
}) {
  const [attachments, setAttachments] = useState([])
  const [attachmentErrors, setAttachmentErrors] = useState([])
  const imageInputRef = useRef(null)
  const fileInputRef = useRef(null)
  const nextAttachmentId = useRef(0)
  const previewUrls = useRef(new Map())
  const companyName = exporter?.companyName || 'Exporter'
  const currentImporter = (
    typeof importerName === 'string' ? importerName.trim() : ''
  ) || 'Demo Importer'
  const threadRef = useRef(null)
  const sendingMessage = useRef(false)
  const refreshingMessages = useRef(false)
  const locallySentMessages = useRef([])
  const hasValidInitialConversationId = Boolean(normalizeConversationId(conversationId))
  const [messageDraft, setMessageDraft] = useState('')
  const [messages, setMessages] = useState([])
  const [isLoadingMessages, setIsLoadingMessages] = useState(hasValidInitialConversationId)
  const [messageLoadError, setMessageLoadError] = useState(
    hasValidInitialConversationId
      ? ''
      : 'This conversation does not have a valid ID.',
  )
  const [sendError, setSendError] = useState('')
  const [isSendingMessage, setIsSendingMessage] = useState(false)
  const [isRefreshingMessages, setIsRefreshingMessages] = useState(false)
  const [refreshError, setRefreshError] = useState('')

  useEffect(() => {
    let cancelled = false
    const normalizedConversationId = normalizeConversationId(conversationId)

    if (!normalizedConversationId) {
      return () => {}
    }

    getConversationMessages(normalizedConversationId)
      .then((loadedMessages) => {
        if (cancelled) return
        const merge = mergeConversationMessages(
          mapConversationMessages(loadedMessages, currentRole),
          locallySentMessages.current,
        )
        locallySentMessages.current = merge.remainingSent
        setMessages(merge.messages)
      })
      .catch((error) => {
        if (cancelled) return
        setMessageLoadError(
          error instanceof Error
            ? error.message
            : 'Could not load conversation messages. Please try again.',
        )
      })
      .finally(() => {
        if (!cancelled) setIsLoadingMessages(false)
      })

    return () => {
      cancelled = true
    }
  }, [conversationId, currentRole])

  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight
    }
  }, [messages])

  useEffect(() => {
    const urls = previewUrls.current
    return () => {
      for (const url of urls.values()) URL.revokeObjectURL(url)
      urls.clear()
    }
  }, [])

  function handleAttachments(event, kind) {
    if (sendingMessage.current) {
      event.target.value = ''
      return
    }

    const accepted = []
    const errors = []

    for (const file of event.target.files) {
      const error = validateAttachment(file, kind)
      if (error) {
        errors.push(`${file.name}: ${error}`)
      } else {
        const id = nextAttachmentId.current++
        const previewUrl = kind === 'image' ? URL.createObjectURL(file) : ''
        if (previewUrl) previewUrls.current.set(id, previewUrl)
        accepted.push({ id, file, kind, previewUrl })
      }
    }

    setAttachments((current) => [...current, ...accepted])
    setAttachmentErrors(errors)
    event.target.value = ''
  }

  function removeAttachment(id) {
    const url = previewUrls.current.get(id)
    if (url) {
      URL.revokeObjectURL(url)
      previewUrls.current.delete(id)
    }
    setAttachments((current) => current.filter((item) => item.id !== id))
  }

  async function handleRefreshMessages() {
    if (sendingMessage.current || isLoadingMessages) return

    const normalizedConversationId = normalizeConversationId(conversationId)
    if (!normalizedConversationId) {
      setRefreshError('This conversation does not have a valid ID.')
      return
    }
    if (!tryStartConversationRefresh(refreshingMessages)) return

    refreshingMessages.current = true
    setIsRefreshingMessages(true)
    setRefreshError('')

    try {
      const loadedMessages = await getConversationMessages(normalizedConversationId)
      const merge = mergeConversationMessages(
        mapConversationMessages(loadedMessages, currentRole),
        locallySentMessages.current,
      )
      locallySentMessages.current = merge.remainingSent
      setMessages(merge.messages)
      setMessageLoadError('')
      setIsLoadingMessages(false)
    } catch (error) {
      setRefreshError(
        error instanceof Error
          ? error.message
          : 'Could not refresh conversation messages. Please try again.',
      )
    } finally {
      finishConversationRefresh(refreshingMessages)
      setIsRefreshingMessages(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (sendingMessage.current) return

    const text = trimMessageText(messageDraft)
    setSendError('')

    const draftError = text || attachments.length === 0
      ? getMessageDraftError(messageDraft)
      : ''
    if (draftError) {
      setSendError(draftError)
      return
    }

    const normalizedConversationId = normalizeConversationId(conversationId)
    if (!normalizedConversationId) {
      setSendError('This conversation does not have a valid ID.')
      return
    }

    sendingMessage.current = true
    setIsSendingMessage(true)

    try {
      const createdMessage = attachments.length > 0
        ? await sendConversationAttachments(
          normalizedConversationId,
          attachments.map((attachment) => attachment.file),
          text,
        )
        : await sendConversationMessage(normalizedConversationId, text)
      const mappedMessage = mapConversationMessage(
        {
          ...createdMessage,
          message_text: createdMessage?.message_text ?? text,
          sender_role: createdMessage?.sender_role ?? currentRole,
        },
        currentRole,
      )

      setMessages((currentMessages) => {
        if (mappedMessage.id !== undefined && mappedMessage.id !== null) {
          const existingIndex = currentMessages.findIndex(
            (message) => message.id === mappedMessage.id,
          )
          if (existingIndex >= 0) {
            return currentMessages.map((message, index) => (
              index === existingIndex ? mappedMessage : message
            ))
          }
        }
        return [...currentMessages, mappedMessage]
      })
      locallySentMessages.current = (() => {
        const existingIndex = locallySentMessages.current.findIndex((message) => (
          (mappedMessage.id !== undefined
            && mappedMessage.id !== null
            && message.id === mappedMessage.id)
          || (mappedMessage.attachments.length === 0
            && (!message.attachments || message.attachments.length === 0)
            && message.text === mappedMessage.text
            && message.senderRole === mappedMessage.senderRole)
        ))
        if (existingIndex >= 0) {
          return locallySentMessages.current.map((message, index) => (
            index === existingIndex ? mappedMessage : message
          ))
        }
        return [...locallySentMessages.current, mappedMessage]
      })()
      setMessageDraft('')
      if (attachments.length > 0) {
        for (const attachment of attachments) {
          const url = previewUrls.current.get(attachment.id)
          if (url) {
            URL.revokeObjectURL(url)
            previewUrls.current.delete(attachment.id)
          }
        }
        const sentIds = new Set(attachments.map((attachment) => attachment.id))
        setAttachments((current) => current.filter((attachment) => !sentIds.has(attachment.id)))
        setAttachmentErrors([])
      }
    } catch (error) {
      setSendError(
        error instanceof Error
          ? error.message
          : 'The message could not be sent. Please try again.',
      )
    } finally {
      sendingMessage.current = false
      setIsSendingMessage(false)
    }
  }

  const draftLength = getMessageLength(messageDraft)
  const isDraftTooLong = draftLength > MESSAGE_MAX_LENGTH

  const conversationViewState = getConversationViewState({
    isLoading: isLoadingMessages,
    errorMessage: messageLoadError,
    messages,
  })

  return (
    <section className="conversation-page" aria-labelledby="conversation-title">
      <style>{`
        .conversation-page {
          min-height: 100%;
          padding: 28px;
          background: #f8f9fb;
          color: #101820;
          font-family: Arial, sans-serif;
        }
        .conversation-page__back {
          max-width: 900px;
          margin: 0 auto 20px;
        }
        .conversation-page__content {
          display: grid;
          max-width: 900px;
          gap: 16px;
          margin: 0 auto;
        }
        .conversation-page__heading,
        .conversation-page__participants,
        .conversation-page__thread,
        .conversation-page__composer {
          padding: 22px;
          background: #fff;
        }
        .conversation-page__heading {
          border-top: 3px solid #c6283d;
        }
        .conversation-page__eyebrow {
          margin: 0 0 7px;
          color: #a51d35;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: .06em;
          text-transform: uppercase;
        }
        .conversation-page__title {
          margin: 0;
          color: #101820;
          font-size: 25px;
          line-height: 1.3;
        }
        .conversation-page__context {
          margin: 8px 0 0;
          color: #667085;
          font-size: 13px;
        }
        .conversation-page__section-title {
          margin: 0 0 14px;
          color: #101820;
          font-size: 15px;
        }
        .conversation-page__participant-list {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }
        .conversation-page__participant {
          display: flex;
          min-width: 0;
          align-items: center;
          gap: 11px;
          padding: 12px;
          border: 1px solid #eaecf0;
          border-radius: 8px;
        }
        .conversation-page__avatar {
          display: flex;
          width: 38px;
          height: 38px;
          flex: 0 0 38px;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          background: #fff1f3;
          color: #a51d35;
          font-size: 14px;
          font-weight: 700;
        }
        .conversation-page__participant-copy {
          display: grid;
          min-width: 0;
          gap: 4px;
        }
        .conversation-page__participant-copy strong {
          overflow: hidden;
          color: #344054;
          font-size: 13px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .conversation-page__participant-copy span {
          color: #667085;
          font-size: 11px;
        }
        .conversation-page__thread {
          display: flex;
          min-height: 240px;
          max-height: min(55vh, 480px);
          flex-direction: column;
          gap: 10px;
          overflow-y: auto;
          overscroll-behavior: contain;
        }
        .conversation-page__refresh {
          display: flex;
          justify-content: flex-end;
        }
        .conversation-page__refresh-error {
          margin: 0;
          color: #b42318;
          font-size: 12px;
        }
        .conversation-page__empty {
          display: grid;
          flex: 1;
          place-items: center;
          margin: 0;
          color: #667085;
          font-size: 13px;
          text-align: center;
        }
        .conversation-page__message {
          max-width: min(80%, 560px);
          padding: 11px 14px;
          font-size: 13px;
          line-height: 1.5;
          overflow-wrap: anywhere;
          white-space: pre-wrap;
        }
        .conversation-page__message-author {
          display: block;
          margin-bottom: 4px;
          font-size: 10px;
          font-weight: 700;
        }
        .conversation-page__message-count {
          margin: 0;
          color: #667085;
          font-size: 11px;
          text-align: right;
        }
        .conversation-page__message-count--over {
          color: #b42318;
          font-weight: 700;
        }
        .conversation-page__message-time {
          display: block;
          margin-top: 4px;
          font-size: 9px;
          opacity: .75;
        }
        .conversation-page__message-attachment {
          display: block;
          margin-top: 8px;
          color: inherit;
          overflow-wrap: anywhere;
        }
        .conversation-page__message-image {
          display: block;
          max-width: 100%;
          max-height: 240px;
          border-radius: 6px;
          object-fit: contain;
        }
        .conversation-page__message-attachment a { color: inherit; }
        .conversation-page__message-attachment-help {
          display: block;
          font-size: 11px;
        }
        .conversation-page__message--sender {
          align-self: flex-end;
          border-radius: 12px 12px 2px 12px;
          background: #c6283d;
          color: #fff;
        }
        .conversation-page__message--sender .conversation-page__message-author {
          color: rgba(255, 255, 255, .8);
        }
        .conversation-page__message--receiver {
          align-self: flex-start;
          border: 1px solid #eaecf0;
          border-radius: 12px 12px 12px 2px;
          background: #f2f4f7;
          color: #344054;
        }
        .conversation-page__message--receiver .conversation-page__message-author {
          color: #667085;
        }
        .conversation-page__composer {
          display: grid;
          gap: 10px;
        }
        .conversation-page__composer label {
          color: #344054;
          font-size: 12px;
          font-weight: 700;
        }
        .conversation-page__composer-row {
          display: flex;
          align-items: flex-end;
          gap: 12px;
        }
        .conversation-page__composer textarea {
          min-height: 44px;
          max-height: 140px;
          flex: 1;
          resize: vertical;
          padding: 11px 12px;
          border: 1px solid #d0d5dd;
          border-radius: 8px;
          color: #101820;
          font: inherit;
          font-size: 13px;
        }
        .conversation-page__composer textarea:focus {
          border-color: #c6283d;
          outline: 2px solid rgba(198, 40, 61, .15);
        }
        .conversation-page__attachment-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .conversation-page__attachment-actions .ui-button {
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .conversation-page__attachment-note,
        .conversation-page__attachment-errors {
          margin: 0;
          color: #667085;
          font-size: 12px;
          line-height: 1.5;
        }
        .conversation-page__attachment-errors { color: #a51d35; }
        .conversation-page__attachments {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
          gap: 8px;
          margin: 0;
          padding: 0;
          list-style: none;
        }
        .conversation-page__attachment {
          display: flex;
          min-width: 0;
          align-items: center;
          gap: 10px;
          padding: 8px;
          border: 1px solid #eaecf0;
          border-radius: 8px;
          background: #f8f9fb;
        }
        .conversation-page__attachment-image,
        .conversation-page__attachment-icon {
          width: 48px;
          height: 48px;
          flex: 0 0 48px;
          border-radius: 6px;
        }
        .conversation-page__attachment-image { object-fit: cover; }
        .conversation-page__attachment-icon {
          display: grid;
          place-items: center;
          background: #fff1f3;
          color: #a51d35;
        }
        .conversation-page__attachment-details {
          display: grid;
          min-width: 0;
          flex: 1;
          gap: 4px;
          color: #667085;
          font-size: 11px;
        }
        .conversation-page__attachment-details strong {
          overflow: hidden;
          color: #344054;
          font-size: 12px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .conversation-page__attachment-remove {
          display: grid;
          width: 32px;
          height: 32px;
          flex: 0 0 32px;
          place-items: center;
          border: 0;
          border-radius: 6px;
          background: transparent;
          color: #667085;
          cursor: pointer;
        }
        .conversation-page__attachment-remove:hover { background: #fff1f3; color: #a51d35; }
        .conversation-page__attachment-remove:focus-visible { outline: 2px solid #c6283d; }
        @media (max-width: 600px) {
          .conversation-page { padding: 20px 14px; }
          .conversation-page__heading,
          .conversation-page__participants,
          .conversation-page__thread,
          .conversation-page__composer { padding: 17px; }
          .conversation-page__title { font-size: 22px; }
          .conversation-page__participant-list { grid-template-columns: 1fr; }
          .conversation-page__thread { min-height: 220px; max-height: 55vh; }
          .conversation-page__composer-row { align-items: stretch; flex-direction: column; }
          .conversation-page__composer-row .ui-button { width: 100%; }
        }
      `}</style>

      <div className="conversation-page__back">
        <Button type="button" variant="outline" onClick={onBack}>
          Back
        </Button>
      </div>

      <div className="conversation-page__content">
        <Card
          as="header"
          className="conversation-page__heading"
          padding="none"
        >
          <p className="conversation-page__eyebrow">TurkLink Messages</p>
          <h1 className="conversation-page__title" id="conversation-title">
            Conversation
          </h1>
          {productName && (
            <p className="conversation-page__context">
              About {productName}
            </p>
          )}
        </Card>

        <Card
          as="section"
          className="conversation-page__participants"
          padding="none"
          aria-labelledby="conversation-participants-title"
        >
          <h2
            className="conversation-page__section-title"
            id="conversation-participants-title"
          >
            Participants
          </h2>
          <div className="conversation-page__participant-list">
            <div className="conversation-page__participant">
              <span className="conversation-page__avatar" aria-hidden="true">
                {currentImporter.charAt(0).toLocaleUpperCase()}
              </span>
              <span className="conversation-page__participant-copy">
                <strong>{currentImporter}</strong>
                <span>Importer (you)</span>
              </span>
            </div>
            <div className="conversation-page__participant">
              <span className="conversation-page__avatar" aria-hidden="true">
                {companyName.charAt(0).toLocaleUpperCase()}
              </span>
              <span className="conversation-page__participant-copy">
                <strong>{companyName}</strong>
                <span>Exporter</span>
              </span>
            </div>
          </div>
        </Card>

        <div className="conversation-page__refresh">
          <Button
            type="button"
            variant="outline"
            size="small"
            onClick={handleRefreshMessages}
            disabled={isRefreshingMessages || isSendingMessage || isLoadingMessages}
          >
            {isRefreshingMessages ? 'Refreshing...' : 'Refresh Messages'}
          </Button>
        </div>
        {isRefreshingMessages && (
          <p role="status" className="conversation-page__refresh-error">
            Refreshing messages...
          </p>
        )}
        {refreshError && (
          <p role="alert" className="conversation-page__refresh-error">
            {refreshError}
          </p>
        )}

        <Card
          as="section"
          className="conversation-page__thread"
          padding="none"
          aria-label="Conversation messages"
          aria-live="polite"
          ref={threadRef}
          tabIndex={0}
        >
          {conversationViewState === 'loading' ? (
            <p className="conversation-page__empty" role="status">
              Loading messages...
            </p>
          ) : conversationViewState === 'error' ? (
            <p className="conversation-page__empty" role="alert">
              {messageLoadError}
            </p>
          ) : conversationViewState === 'empty' ? (
            <p className="conversation-page__empty">
              Start the conversation with {companyName}.
            </p>
          ) : (
            messages.map((message) => {
              const displayTime = formatMessageTime(message.sentAt)
              return (
                <div
                  className={`conversation-page__message conversation-page__message--${message.sender}`}
                  key={message.id}
                >
                  <span className="conversation-page__message-author">
                    {message.senderName
                      || (message.sender === 'receiver' ? companyName : currentImporter)}
                  </span>
                  {message.text}
                  {message.attachments?.map((attachment, index) => (
                    <MessageAttachment key={attachment?.id ?? index} attachment={attachment} />
                  ))}
                  {displayTime && (
                    <time
                      className="conversation-page__message-time"
                      dateTime={getMessageDateTime(message.sentAt)}
                    >
                      {displayTime}
                    </time>
                  )}
                </div>
              )
            })
          )}
        </Card>

        <Card
          as="form"
          className="conversation-page__composer"
          padding="none"
          onSubmit={handleSubmit}
        >
          <label htmlFor="conversation-message">Write a message</label>
          <div className="conversation-page__attachment-actions">
            <Button variant="outline" size="small" disabled={isSendingMessage} onClick={() => fileInputRef.current.click()}>
              <Icon name="paperclip" size={16} /> Attach files
            </Button>
            <Button variant="outline" size="small" disabled={isSendingMessage} onClick={() => imageInputRef.current.click()}>
              <Icon name="image" size={16} /> Attach images
            </Button>
            <input ref={fileInputRef} type="file" accept={DOCUMENT_ACCEPT} multiple hidden disabled={isSendingMessage} onChange={(event) => handleAttachments(event, 'document')} aria-label="Select files" />
            <input ref={imageInputRef} type="file" accept={IMAGE_ACCEPT} multiple hidden disabled={isSendingMessage} onChange={(event) => handleAttachments(event, 'image')} aria-label="Select images" />
          </div>
          <p className="conversation-page__attachment-note">
            {ALLOWED_ATTACHMENTS_TEXT}
          </p>
          {attachmentErrors.length > 0 && (
            <div className="conversation-page__attachment-errors" role="alert">
              {attachmentErrors.map((error, index) => <div key={`${index}-${error}`}>{error}</div>)}
            </div>
          )}
          {attachments.length > 0 && (
            <ul className="conversation-page__attachments" aria-label="Selected attachments">
              {attachments.map((attachment) => (
                <AttachmentPreview
                  key={attachment.id}
                  attachment={attachment}
                  onRemove={removeAttachment}
                  disabled={isSendingMessage}
                />
              ))}
            </ul>
          )}
          <div className="conversation-page__composer-row">
            <textarea
              id="conversation-message"
              value={messageDraft}
              onChange={(event) => {
                setMessageDraft(event.target.value)
                if (sendError) setSendError('')
              }}
              placeholder="Type a message..."
              rows={2}
              disabled={isSendingMessage}
              aria-describedby="conversation-message-count"
              aria-invalid={isDraftTooLong || undefined}
            />
            <Button
              type="submit"
              variant="primary"
              disabled={(draftLength === 0 && attachments.length === 0) || isDraftTooLong || isSendingMessage}
            >
              {isSendingMessage ? 'Sending...' : 'Send'}
            </Button>
          </div>
          <p
            id="conversation-message-count"
            className={`conversation-page__message-count${isDraftTooLong ? ' conversation-page__message-count--over' : ''}`}
          >
            {draftLength} / {MESSAGE_MAX_LENGTH} characters
            {isDraftTooLong && ` (${draftLength - MESSAGE_MAX_LENGTH} over the limit)`}
          </p>
          {sendError && (
            <p className="conversation-page__attachment-errors" role="alert">
              {sendError}
            </p>
          )}
        </Card>
      </div>
    </section>
  )
}

export default Conversation
