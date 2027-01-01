import { useEffect, useRef, useState } from 'react'
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, X } from 'lucide-react'

interface DatePickerProps {
  id: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  clearLabel?: string
  disabled?: boolean
}

type CalendarView = 'days' | 'months' | 'years'
type CalendarPlacement = { side: 'above' | 'below'; align: 'left' | 'right' }

const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const YEARS_PER_PAGE = 12

function parseDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null
}

function toDateValue(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDate(value: string): string {
  const date = parseDate(value)
  return date?.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) ?? ''
}

export function DatePicker({
  id,
  value,
  onChange,
  placeholder = 'Select a date',
  clearLabel = 'Clear date',
  disabled = false,
}: DatePickerProps) {
  const selectedDate = parseDate(value)
  const today = new Date()
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<CalendarView>('days')
  const [viewYear, setViewYear] = useState(selectedDate?.getFullYear() ?? today.getFullYear())
  const [viewMonth, setViewMonth] = useState(selectedDate?.getMonth() ?? today.getMonth())
  const [yearPageStart, setYearPageStart] = useState(
    () => Math.floor((selectedDate?.getFullYear() ?? today.getFullYear()) / YEARS_PER_PAGE) * YEARS_PER_PAGE,
  )
  const [placement, setPlacement] = useState<CalendarPlacement>({ side: 'below', align: 'left' })
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return

    const updatePlacement = () => {
      const trigger = triggerRef.current
      if (!trigger) return
      const rect = trigger.getBoundingClientRect()
      const popoverWidth = Math.min(272, window.innerWidth - 16)
      const align = rect.left + popoverWidth > window.innerWidth - 8 ? 'right' : 'left'
      const spaceBelow = window.innerHeight - rect.bottom - 8
      const spaceAbove = rect.top - 8
      const side = spaceBelow < 300 && spaceAbove > spaceBelow ? 'above' : 'below'
      setPlacement({ side, align })
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      triggerRef.current?.focus()
    }

    updatePlacement()
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('resize', updatePlacement)
    window.addEventListener('scroll', updatePlacement, true)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('resize', updatePlacement)
      window.removeEventListener('scroll', updatePlacement, true)
    }
  }, [open])

  const changeMonth = (offset: number) => {
    const date = new Date(viewYear, viewMonth + offset, 1)
    setViewYear(date.getFullYear())
    setViewMonth(date.getMonth())
  }

  const selectDay = (day: number) => {
    onChange(toDateValue(new Date(viewYear, viewMonth, day)))
    setOpen(false)
  }

  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay()
  const dayCount = new Date(viewYear, viewMonth + 1, 0).getDate()
  const dayCells: Array<number | null> = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: dayCount }, (_, index) => index + 1),
  ]
  while (dayCells.length % 7 !== 0) dayCells.push(null)

  const headerLabel = view === 'years'
    ? `${yearPageStart} – ${yearPageStart + YEARS_PER_PAGE - 1}`
    : view === 'months'
      ? String(viewYear)
      : `${MONTHS[viewMonth]} ${viewYear}`

  const changeView = () => {
    if (view === 'days') {
      setYearPageStart(Math.floor(viewYear / YEARS_PER_PAGE) * YEARS_PER_PAGE)
      setView('years')
    } else if (view === 'years') {
      setView('months')
    } else {
      setView('days')
    }
  }

  const navigateHeader = (offset: -1 | 1) => {
    if (view === 'years') setYearPageStart((current) => current + offset * YEARS_PER_PAGE)
    else if (view === 'months') setViewYear((current) => current + offset)
    else changeMonth(offset)
  }

  const toggleCalendar = () => {
    if (!open) {
      const initialViewDate = parseDate(value) ?? new Date()
      setViewYear(initialViewDate.getFullYear())
      setViewMonth(initialViewDate.getMonth())
      setYearPageStart(Math.floor(initialViewDate.getFullYear() / YEARS_PER_PAGE) * YEARS_PER_PAGE)
      setView('days')
    }
    setOpen((current) => !current)
  }

  return (
    <div className="date-picker" ref={containerRef}>
      <div className={`date-picker__control${value ? ' date-picker__control--has-value' : ''}`}>
        <button
          ref={triggerRef}
          type="button"
          id={id}
          className={`date-picker__trigger${open ? ' date-picker__trigger--open' : ''}`}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={`${id}-calendar`}
          disabled={disabled}
          onClick={toggleCalendar}
        >
          <CalendarDays size={14} aria-hidden="true" />
          <span className={`date-picker__value${value ? '' : ' date-picker__value--placeholder'}`}>
            {value ? formatDate(value) : placeholder}
          </span>
          {open ? <ChevronUp size={13} aria-hidden="true" /> : <ChevronDown size={13} aria-hidden="true" />}
        </button>
        {value && !disabled && (
          <button
            type="button"
            className="date-picker__clear"
            aria-label={clearLabel}
            onClick={() => onChange('')}
          >
            <X size={13} aria-hidden="true" />
          </button>
        )}
      </div>

      {open && (
        <div
          id={`${id}-calendar`}
          className={`date-picker__popover date-picker__popover--${placement.side} date-picker__popover--align-${placement.align}`}
          role="dialog"
          aria-label="Choose a date"
        >
          <div className="date-picker__header">
            <button type="button" className="date-picker__nav" aria-label="Previous" onClick={() => navigateHeader(-1)}>
              <ChevronLeft size={15} aria-hidden="true" />
            </button>
            <button type="button" className="date-picker__heading" aria-label={`Choose month and year, ${headerLabel}`} onClick={changeView}>
              {headerLabel}
              <ChevronDown size={12} aria-hidden="true" />
            </button>
            <button type="button" className="date-picker__nav" aria-label="Next" onClick={() => navigateHeader(1)}>
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </div>

          {view === 'years' && (
            <div className="date-picker__choice-grid date-picker__choice-grid--years">
              {Array.from({ length: YEARS_PER_PAGE }, (_, index) => yearPageStart + index).map((year) => (
                <button
                  key={year}
                  type="button"
                  className={`date-picker__choice${year === viewYear ? ' date-picker__choice--selected' : ''}${year === today.getFullYear() ? ' date-picker__choice--today' : ''}`}
                  onClick={() => { setViewYear(year); setView('months') }}
                >
                  {year}
                </button>
              ))}
            </div>
          )}

          {view === 'months' && (
            <div className="date-picker__choice-grid">
              {SHORT_MONTHS.map((month, index) => (
                <button
                  key={month}
                  type="button"
                  className={`date-picker__choice${index === viewMonth && viewYear === selectedDate?.getFullYear() ? ' date-picker__choice--selected' : ''}${index === today.getMonth() && viewYear === today.getFullYear() ? ' date-picker__choice--today' : ''}`}
                  onClick={() => { setViewMonth(index); setView('days') }}
                >
                  {month}
                </button>
              ))}
            </div>
          )}

          {view === 'days' && (
            <>
              <div className="date-picker__weekdays" aria-hidden="true">
                {DAYS.map((day) => <span key={day}>{day}</span>)}
              </div>
              <div className="date-picker__days">
                {dayCells.map((day, index) => {
                  if (day === null) return <span className="date-picker__blank" key={`blank-${index}`} />
                  const isSelected = day === selectedDate?.getDate()
                    && viewMonth === selectedDate.getMonth()
                    && viewYear === selectedDate.getFullYear()
                  const isToday = day === today.getDate()
                    && viewMonth === today.getMonth()
                    && viewYear === today.getFullYear()
                  const accessibleDate = new Date(viewYear, viewMonth, day).toLocaleDateString(undefined, {
                    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
                  })
                  return (
                    <button
                      key={day}
                      type="button"
                      className={`date-picker__day${isSelected ? ' date-picker__day--selected' : ''}${!isSelected && isToday ? ' date-picker__day--today' : ''}`}
                      aria-label={accessibleDate}
                      aria-pressed={isSelected}
                      onClick={() => selectDay(day)}
                    >
                      {day}
                    </button>
                  )
                })}
              </div>
              <div className="date-picker__footer">
                <button
                  type="button"
                  onClick={() => {
                    setViewYear(today.getFullYear())
                    setViewMonth(today.getMonth())
                    onChange(toDateValue(today))
                    setOpen(false)
                  }}
                >
                  Today
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
