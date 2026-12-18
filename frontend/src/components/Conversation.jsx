import { useEffect, useRef, useState } from 'react'
import Button from './ui/Button.jsx'
import Card from './ui/Card.jsx'

function Conversation({
  exporter,
  importerName = 'Demo Importer',
  productName,
  onBack,
}) {
  const companyName = exporter?.companyName || 'Exporter'
  const currentImporter = (
    typeof importerName === 'string' ? importerName.trim() : ''
  ) || 'Demo Importer'
  const threadRef = useRef(null)
  const [messageDraft, setMessageDraft] = useState('')
  const [messages, setMessages] = useState([
    {
      id: 0,
      sender: 'receiver',
      text: 'Hello! Thanks for reaching out. How can we help?',
    },
  ])

  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight
    }
  }, [messages])

  function handleSubmit(event) {
    event.preventDefault()
    const text = messageDraft.trim()

    if (!text) return

    setMessages((currentMessages) => [
      ...currentMessages,
      { id: currentMessages.length, sender: 'sender', text },
    ])
    setMessageDraft('')
  }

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
        .conversation-page__demo-note {
          margin: 0;
          padding: 12px 14px;
          border: 1px solid #f3d9de;
          border-radius: 8px;
          background: #fff8f9;
          color: #7f2634;
          font-size: 12px;
          line-height: 1.5;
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

        <p className="conversation-page__demo-note" role="status">
          Demo only: sample and sent messages stay local; nothing is delivered or saved.
        </p>

        <Card
          as="section"
          className="conversation-page__thread"
          padding="none"
          aria-label="Conversation messages"
          aria-live="polite"
          ref={threadRef}
          tabIndex={0}
        >
          {messages.length === 0 ? (
            <p className="conversation-page__empty">
              Start the conversation with {companyName}.
            </p>
          ) : (
            messages.map((message) => (
              <div
                className={`conversation-page__message conversation-page__message--${message.sender}`}
                key={message.id}
              >
                <span className="conversation-page__message-author">
                  {message.sender === 'receiver' ? companyName : currentImporter}
                </span>
                {message.text}
              </div>
            ))
          )}
        </Card>

        <Card
          as="form"
          className="conversation-page__composer"
          padding="none"
          onSubmit={handleSubmit}
        >
          <label htmlFor="conversation-message">Write a demo message</label>
          <div className="conversation-page__composer-row">
            <textarea
              id="conversation-message"
              value={messageDraft}
              onChange={(event) => setMessageDraft(event.target.value)}
              placeholder="Type a message..."
              rows={2}
            />
            <Button
              type="submit"
              variant="primary"
              disabled={!messageDraft.trim()}
            >
              Send
            </Button>
          </div>
        </Card>
      </div>
    </section>
  )
}

export default Conversation
