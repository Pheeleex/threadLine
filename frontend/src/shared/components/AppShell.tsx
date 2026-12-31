import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { CircleUserRound, Inbox, RotateCcw, Scissors } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { Button } from './ui/Button'
import { resetDemoData } from '../demoData'

export function AppShell({ children }: { children: ReactNode }) {
  const [resetOpen, setResetOpen] = useState(false)
  const [resetError, setResetError] = useState('')
  const resetDialogRef = useRef<HTMLDialogElement>(null)
  const cancelResetRef = useRef<HTMLButtonElement>(null)
  const resetTriggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!resetOpen) {
      resetTriggerRef.current?.focus()
      return
    }

    const dialog = resetDialogRef.current
    if (!dialog) return
    dialog.showModal()
    cancelResetRef.current?.focus()
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [resetOpen])

  const openReset = (event: MouseEvent<HTMLButtonElement>) => {
    resetTriggerRef.current = event.currentTarget
    setResetError('')
    setResetOpen(true)
  }

  const closeReset = () => {
    setResetError('')
    setResetOpen(false)
  }

  const confirmReset = () => {
    try {
      resetDemoData()
      window.location.reload()
    } catch {
      setResetError('Demo data could not be reset. Check browser storage access and try again.')
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Main navigation">
        <NavLink to="/inbox" className="brand-lockup" aria-label="Threadline home">
          <span className="brand-mark"><Scissors size={18} strokeWidth={1.7} /></span>
          <span className="brand-name">threadline<span>STUDIO DESK</span></span>
        </NavLink>
        <div className="workspace-switcher"><span className="workspace-avatar">S</span><span><strong>Studio Ade</strong><small>Fashion studio</small></span></div>
        <p className="nav-section-label">WORKSPACE</p>
        <nav className="main-nav">
          <NavLink to="/inbox" aria-label="Inbox" title="Inbox" className={({ isActive }) => `nav-item${isActive ? ' nav-item--active' : ''}`}><Inbox size={17} /><span>Inbox</span></NavLink>
          <NavLink to="/customers" aria-label="Customers" title="Customers" className={({ isActive }) => `nav-item${isActive ? ' nav-item--active' : ''}`}><CircleUserRound size={17} /><span>Customers</span></NavLink>
          <NavLink to="/jobs" aria-label="Jobs" title="Jobs" className={({ isActive }) => `nav-item${isActive ? ' nav-item--active' : ''}`}><Scissors size={17} /><span>Jobs</span></NavLink>
        </nav>
        <div className="sidebar-bottom">
          <div className="prototype-callout"><span className="callout-sparkle">✳</span><div><strong>Prototype space</strong><p>Sample data only. Your messages are not connected.</p></div></div>
          <button type="button" className="demo-reset-button" aria-label="Reset demo data" onClick={openReset}><RotateCcw size={14} />Reset demo data</button>
          <div className="profile-row"><span className="profile-avatar">SA</span><span><strong>Studio Ade</strong><small>Owner</small></span></div>
        </div>
      </aside>
      <main className="main-content">{children}</main>
      <nav className="mobile-nav" aria-label="Main navigation">
        <NavLink to="/inbox" className={({ isActive }) => `mobile-nav__item${isActive ? ' mobile-nav__item--active' : ''}`}><Inbox size={18} /><span>Inbox</span></NavLink>
        <NavLink to="/customers" className={({ isActive }) => `mobile-nav__item${isActive ? ' mobile-nav__item--active' : ''}`}><CircleUserRound size={18} /><span>Customers</span></NavLink>
        <NavLink to="/jobs" className={({ isActive }) => `mobile-nav__item${isActive ? ' mobile-nav__item--active' : ''}`}><Scissors size={18} /><span>Jobs</span></NavLink>
        <button type="button" className="mobile-nav__item mobile-nav__reset" aria-label="Reset demo data" onClick={openReset}><RotateCcw size={18} /><span>Reset</span></button>
      </nav>
      {resetOpen && (
        <dialog
          ref={resetDialogRef}
          className="demo-reset-dialog"
          role="alertdialog"
          aria-labelledby="demo-reset-title"
          aria-describedby="demo-reset-description"
          onCancel={(event) => { event.preventDefault(); closeReset() }}
          onClick={(event) => { if (event.target === event.currentTarget) closeReset() }}
        >
          <p className="eyebrow">PROTOTYPE DATA</p>
          <h2 id="demo-reset-title">Restore the sample workspace?</h2>
          <p id="demo-reset-description">This removes Threadline’s saved prototype changes and restores the prepared conversations, customers, and job suggestion. It does not send or delete any external messages.</p>
          {resetError && <p className="demo-reset-error" role="alert">{resetError}</p>}
          <div className="demo-reset-actions">
            <Button ref={cancelResetRef} variant="secondary" onClick={closeReset}>Cancel</Button>
            <Button variant="primary" onClick={confirmReset}>Restore sample data</Button>
          </div>
        </dialog>
      )}
    </div>
  )
}
