import { useState } from 'react'
import { ArrowLeft, Copy } from 'lucide-react'
import type { Conversation } from '../types'
import { ChannelMark } from './ChannelMark'

interface MessageThreadProps {
  conversation: Conversation
  draftStatus: 'idle' | 'saving' | 'saved' | 'error'
  onDraftChange: (draft: string) => void
  onBack?: () => void
}

const draftStatusText = {
  idle: 'Private sample draft · not sent',
  saving: 'Saving draft…',
  saved: 'Saved in this browser',
  error: 'Could not save this draft',
}

export function MessageThread({ conversation, draftStatus, onDraftChange, onBack }: MessageThreadProps) {
  const [copyFeedback, setCopyFeedback] = useState<{ draft: string; status: 'copied' | 'error' } | null>(null)
  const copyStatus = copyFeedback?.draft === conversation.replyDraft ? copyFeedback.status : null

  const copyDraft = async () => {
    const draft = conversation.replyDraft
    try {
      if (typeof navigator.clipboard?.writeText !== 'function') throw new Error('Clipboard is unavailable')
      await navigator.clipboard.writeText(draft)
      setCopyFeedback({ draft, status: 'copied' })
    } catch {
      setCopyFeedback({ draft, status: 'error' })
    }
  }

  return (
    <section className="thread-panel" aria-label={`Conversation with ${conversation.customerName}`}>
      <header className="thread-header">
        <div className="thread-header__identity">
          {onBack && <button type="button" className="icon-button mobile-back" onClick={onBack} aria-label="Back to conversations"><ArrowLeft size={18} /></button>}
          <span className="avatar avatar--large">{conversation.initials}</span>
          <div>
            <h2>{conversation.customerName}</h2>
            <p><ChannelMark channel={conversation.channel} /> <span>via {conversation.channel === 'whatsapp' ? 'WhatsApp' : conversation.channel === 'instagram' ? 'Instagram' : 'Email'}</span></p>
          </div>
        </div>
      </header>
      <div className="thread-body">
        <div className="day-divider"><span>Recent messages</span></div>
        <div className="message-stack">
          {conversation.messages.map((message) => (
            <article key={message.id} className={`message-row message-row--${message.direction}`}>
              <div className="message-bubble">
                <p>{message.body}</p>
                <span>{message.time}</span>
              </div>
            </article>
          ))}
        </div>
      </div>
      <section className="reply-card" aria-labelledby="reply-title">
        <div className="reply-card__topline">
          <div className="reply-title-group"><span className="sparkle-mark">✳</span><div><h3 id="reply-title">Suggested reply</h3><p>Sample text · edit as needed</p></div></div>
          <span className="fixture-badge">SAMPLE TEXT</span>
        </div>
        <label className="sr-only" htmlFor="reply-draft">Edit suggested reply</label>
        <textarea id="reply-draft" value={conversation.replyDraft} onChange={(event) => onDraftChange(event.target.value)} rows={3} />
        <div className="reply-card__footer">
          <span className={`draft-state draft-state--${draftStatus}`}><span className="draft-state__dot" />{draftStatusText[draftStatus]}</span>
          {copyStatus && <span className={`draft-copy-feedback${copyStatus === 'error' ? ' draft-copy-feedback--error' : ''}`} role="status">{copyStatus === 'copied' ? 'Copied to clipboard' : 'Could not copy. Select the draft to copy it.'}</span>}
          <div className="reply-card__actions">
            <span className="prototype-tag">Draft only</span>
            <button type="button" className="copy-draft-button" onClick={() => void copyDraft()} disabled={!conversation.replyDraft.trim()}>
              <Copy size={13} aria-hidden="true" /> Copy draft
            </button>
          </div>
        </div>
      </section>
    </section>
  )
}
