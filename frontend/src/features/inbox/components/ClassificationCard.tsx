import type { ReactNode } from 'react'
import { Clock3, Tag } from 'lucide-react'
import type { Classification } from '../types'

export function ClassificationCard({ classification, children }: { classification: Classification; children?: ReactNode }) {
  return (
    <aside className="insight-panel" aria-label="Sample classification">
      <div className="insight-heading"><div><p className="eyebrow">MESSAGE OVERVIEW</p><h3>At a glance</h3></div></div>
      <div className="classification-summary"><span className="category-icon"><Tag size={15} /></span><div><span className="classification-label">Category</span><strong>{classification.category}</strong></div></div>
      <div className="classification-tags"><span className={`pill pill--priority pill--priority-${classification.priority.toLowerCase()}`}><span className="priority-dot" />{classification.priority} priority</span><span className="pill pill--status"><Clock3 size={13} />{classification.status}</span></div>
      <div className="insight-divider" />
      <div className="insight-note"><p className="eyebrow">CONTEXT</p><p>{classification.note}</p></div>
      <div className="fixture-disclaimer"><span className="fixture-badge">SAMPLE</span><span>Example classification for this prototype</span></div>
      {children && <><div className="insight-divider" />{children}</>}
    </aside>
  )
}
