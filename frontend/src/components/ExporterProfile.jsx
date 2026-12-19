import { useState } from 'react'
import Button from './ui/Button.jsx'
import Card from './ui/Card.jsx'
import Conversation from './Conversation.jsx'
import Alert from './ui/Alert.jsx'
import { startConversation } from '../services/conversationService.js'
import { normalizeConversationId } from './conversationViewState.js'

function ExporterProfile({ exporter, userName, onBack }) {
  const [showConversation, setShowConversation] = useState(false)
  const [isStartingConversation, setIsStartingConversation] = useState(false)
  const [conversationError, setConversationError] = useState('')
  const [conversationId, setConversationId] = useState(null)
  const profile = exporter || {}
  const companyName = profile.companyName || 'Exporter'
  const displayValue = (value) => (value ? value : 'Not provided')

  async function openConversation() {
    if (isStartingConversation) return
    if (!Number.isSafeInteger(profile.exporterId)) {
      setConversationError('This exporter profile cannot start a conversation right now.')
      return
    }
    setIsStartingConversation(true)
    setConversationError('')
    try {
      // Product Owner decision: the Exporter Profile starts the conversation
      // with exporter_id alone, independently of any product.
      const conversation = await startConversation({ exporterId: profile.exporterId })
      const returnedConversationId = normalizeConversationId(conversation?.id)
      if (!returnedConversationId) {
        setConversationError('The server did not return a valid conversation ID.')
        return
      }
      setConversationId(returnedConversationId)
      setShowConversation(true)
    } catch (error) {
      setConversationError(
        error instanceof Error ? error.message : 'The conversation could not be started. Please try again.',
      )
    } finally {
      setIsStartingConversation(false)
    }
  }

  if (showConversation) {
    return (
      <Conversation
        exporter={profile}
        importerName={userName}
        conversationId={conversationId}
        currentRole="importer"
        onBack={() => setShowConversation(false)}
      />
    )
  }

  return (
    <section className="exporter-profile-page" aria-labelledby="exporter-profile-title">
      <style>{`
        .exporter-profile-page {
          min-height: 100%;
          padding: 28px;
          background: #f8f9fb;
          color: #101820;
          font-family: Arial, sans-serif;
        }
        .exporter-profile-page__back {
          margin-bottom: 20px;
        }
        .exporter-profile-page__layout {
          display: grid;
          grid-template-columns: minmax(260px, .7fr) minmax(320px, 1.3fr);
          gap: 24px;
          max-width: 1100px;
          margin: 0 auto;
          align-items: start;
        }
        .exporter-profile-page__identity {
          padding: 28px;
          text-align: center;
        }
        .exporter-profile-page__logo {
          display: flex;
          width: 132px;
          height: 132px;
          margin: 0 auto 18px;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          border: 1px solid #eaecf0;
          border-radius: 16px;
          background: #f2f4f7;
        }
        .exporter-profile-page__logo img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .exporter-profile-page__logo-placeholder {
          color: #667085;
          font-size: 13px;
          line-height: 1.4;
        }
        .exporter-profile-page__name {
          margin: 0;
          color: #101820;
          font-size: 24px;
          line-height: 1.3;
        }
        .exporter-profile-page__country {
          display: inline-flex;
          margin: 10px 0 0;
          padding: 6px 10px;
          border-radius: 20px;
          background: #fff1f3;
          color: #a51d35;
          font-size: 12px;
          font-weight: 700;
        }
        .exporter-profile-page__details {
          padding: 28px;
        }
        .exporter-profile-page__heading {
          margin: 0 0 18px;
          color: #101820;
          font-size: 20px;
        }
        .exporter-profile-page__facts {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 0 18px;
          margin: 0;
          border-top: 1px solid #eaecf0;
        }
        .exporter-profile-page__fact {
          min-width: 0;
          padding: 14px 0;
          border-bottom: 1px solid #eaecf0;
        }
        .exporter-profile-page__fact--wide {
          grid-column: 1 / -1;
        }
        .exporter-profile-page__fact dt {
          margin-bottom: 6px;
          color: #667085;
          font-size: 11px;
        }
        .exporter-profile-page__fact dd {
          margin: 0;
          color: #344054;
          font-size: 13px;
          font-weight: 700;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }
        .exporter-profile-page__actions {
          display: flex;
          margin-top: 22px;
          justify-content: flex-end;
        }
        @media (max-width: 760px) {
          .exporter-profile-page { padding: 20px 14px; }
          .exporter-profile-page__layout { grid-template-columns: 1fr; gap: 14px; }
          .exporter-profile-page__identity,
          .exporter-profile-page__details { padding: 20px; }
          .exporter-profile-page__name { font-size: 21px; }
          .exporter-profile-page__facts { grid-template-columns: 1fr; }
          .exporter-profile-page__fact--wide { grid-column: auto; }
          .exporter-profile-page__actions { justify-content: stretch; }
          .exporter-profile-page__actions .ui-button { width: 100%; }
        }
        @media (max-width: 420px) {
          .exporter-profile-page__logo {
            width: 112px;
            height: 112px;
          }
        }
      `}</style>

      <div className="exporter-profile-page__back">
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            if (typeof onBack === 'function') {
              onBack()
            }
          }}
        >
          Back
        </Button>
      </div>

      <div className="exporter-profile-page__layout">
        <Card
          as="article"
          className="exporter-profile-page__identity"
          padding="none"
        >
          <div className="exporter-profile-page__logo">
            {profile.logo ? (
              <img src={profile.logo} alt={`${companyName} logo`} />
            ) : (
              <span className="exporter-profile-page__logo-placeholder">
                Logo unavailable
              </span>
            )}
          </div>
          <h1 className="exporter-profile-page__name" id="exporter-profile-title">
            {companyName}
          </h1>
          <p className="exporter-profile-page__country">
            {displayValue(profile.country)}
          </p>
        </Card>

        <Card
          as="article"
          className="exporter-profile-page__details"
          padding="none"
        >
          <h2 className="exporter-profile-page__heading">Exporter information</h2>
          <dl className="exporter-profile-page__facts">
            <div className="exporter-profile-page__fact">
              <dt>Company name</dt>
              <dd>{displayValue(profile.companyName)}</dd>
            </div>
            <div className="exporter-profile-page__fact">
              <dt>Country</dt>
              <dd>{displayValue(profile.country)}</dd>
            </div>
            <div className="exporter-profile-page__fact">
              <dt>Contact person</dt>
              <dd>{displayValue(profile.contactPerson)}</dd>
            </div>
            <div className="exporter-profile-page__fact">
              <dt>Email</dt>
              <dd>{displayValue(profile.email)}</dd>
            </div>
            <div className="exporter-profile-page__fact">
              <dt>Phone number</dt>
              <dd>{displayValue(profile.phone)}</dd>
            </div>
            <div className="exporter-profile-page__fact exporter-profile-page__fact--wide">
              <dt>Business address</dt>
              <dd>{displayValue(profile.businessAddress)}</dd>
            </div>
          </dl>

          <div className="exporter-profile-page__actions">
            <Button
              type="button"
              variant="primary"
              onClick={openConversation}
              disabled={isStartingConversation}
            >
              Chat with Exporter
            </Button>
          </div>
          {conversationError && <Alert variant="error">{conversationError}</Alert>}
        </Card>
      </div>
    </section>
  )
}

export default ExporterProfile
