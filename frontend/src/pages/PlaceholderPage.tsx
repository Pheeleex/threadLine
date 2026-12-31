import { ArrowRight, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'

export function PlaceholderPage({ title, eyebrow }: { title: string; eyebrow: string }) {
  return (
    <section className="placeholder-page">
      <p className="eyebrow">{eyebrow.toUpperCase()}</p>
      <h1>{title}</h1>
      <div className="placeholder-card"><span className="placeholder-card__icon"><Sparkles size={17} /></span><div><h2>This part of the studio is taking shape</h2><p>Job tracking and production planning arrive in a later prototype stage.</p><Link to="/inbox">Back to your inbox <ArrowRight size={14} /></Link></div></div>
    </section>
  )
}
