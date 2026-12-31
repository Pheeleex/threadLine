import { forwardRef, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { ChangeEvent, ChangeEventHandler, FocusEventHandler, ForwardedRef, KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Check, ChevronDown, ChevronUp, Search } from 'lucide-react'

export interface SelectOption {
  label: string
  value: string
  supportingText?: string
  count?: number
  disabled?: boolean
}

export type SelectVariant = 'regular' | 'compact' | 'filter'

interface DropdownPosition {
  top: number
  left: number
  width: number
  maxHeight: number
}

interface SelectProps {
  id?: string
  name?: string
  value: string
  options: readonly SelectOption[]
  variant?: SelectVariant
  placeholder?: string
  sortOptionsAlphabetically?: boolean
  className?: string
  required?: boolean
  disabled?: boolean
  'aria-label'?: string
  onChange?: ChangeEventHandler<HTMLSelectElement>
  onBlur?: FocusEventHandler<HTMLSelectElement>
}

function findEnabledOptionIndex(options: readonly SelectOption[], startIndex: number, direction: 1 | -1) {
  if (options.length === 0) return 0

  const normalizedStart = Math.min(Math.max(startIndex, 0), options.length - 1)
  for (let offset = 0; offset < options.length; offset += 1) {
    const index = (normalizedStart + direction * offset + options.length * 2) % options.length
    if (!options[index]?.disabled) return index
  }

  return 0
}

function assignSelectRef(ref: ForwardedRef<HTMLSelectElement>, element: HTMLSelectElement | null) {
  if (typeof ref === 'function') ref(element)
  else if (ref) ref.current = element
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  {
    id,
    name,
    value,
    options,
    variant = 'regular',
    placeholder = 'Select an option',
    sortOptionsAlphabetically = true,
    className = '',
    required = false,
    disabled = false,
    'aria-label': ariaLabel,
    onChange,
    onBlur,
  },
  forwardedRef,
) {
  const generatedId = useId()
  const inputId = id ?? name ?? generatedId
  const listboxId = `${inputId}-options`
  const nativeSelectRef = useRef<HTMLSelectElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const optionsListRef = useRef<HTMLDivElement>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [highlightedIndex, setHighlightedIndex] = useState(0)
  const [dropdownPosition, setDropdownPosition] = useState<DropdownPosition | null>(null)

  const normalizedOptions = useMemo(() => {
    const nextOptions = [...options]
    if (!sortOptionsAlphabetically) return nextOptions

    const [firstOption, ...remainingOptions] = nextOptions
    if (!firstOption) return nextOptions
    const sorted = remainingOptions.sort((first, second) => first.label.localeCompare(second.label)
      || (first.supportingText ?? '').localeCompare(second.supportingText ?? ''))
    return firstOption.value === ''
      ? [firstOption, ...sorted]
      : [firstOption, ...sorted].sort((first, second) => first.label.localeCompare(second.label))
  }, [options, sortOptionsAlphabetically])

  const filteredOptions = useMemo(() => normalizedOptions.filter((option) =>
    `${option.label} ${option.supportingText ?? ''}`.toLocaleLowerCase().includes(searchQuery.toLocaleLowerCase())),
  [normalizedOptions, searchQuery])
  const showSearch = normalizedOptions.length > 5
  const selectedOption = normalizedOptions.find((option) => option.value === value)
  const displayLabel = selectedOption
    ? [selectedOption.label, selectedOption.supportingText].filter(Boolean).join(' · ')
    : ''

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    const viewportPadding = 8
    const preferredHeight = 280
    const spaceBelow = window.innerHeight - rect.bottom - viewportPadding
    const spaceAbove = rect.top - viewportPadding
    const opensAbove = spaceBelow < Math.min(preferredHeight, 240) && spaceAbove > spaceBelow
    const maxHeight = Math.max(80, Math.min(preferredHeight, opensAbove ? spaceAbove : spaceBelow))
    const nextPosition = {
      top: opensAbove ? rect.top - maxHeight - 4 : rect.bottom + 4,
      left: rect.left,
      width: rect.width,
      maxHeight,
    }
    setDropdownPosition((current) => current
      && current.top === nextPosition.top
      && current.left === nextPosition.left
      && current.width === nextPosition.width
      && current.maxHeight === nextPosition.maxHeight
      ? current
      : nextPosition)
  }, [])

  const closeMenu = useCallback((returnFocus = false) => {
    setIsOpen(false)
    setSearchQuery('')
    if (returnFocus) triggerRef.current?.focus()
  }, [])

  const openMenu = useCallback(() => {
    if (disabled) return
    const selectedIndex = normalizedOptions.findIndex((option) => option.value === value)
    setHighlightedIndex(findEnabledOptionIndex(normalizedOptions, Math.max(selectedIndex, 0), 1))
    setSearchQuery('')
    setIsOpen(true)
  }, [disabled, normalizedOptions, value])

  const selectOption = useCallback((option: SelectOption) => {
    if (option.disabled || !nativeSelectRef.current) return
    if (nativeSelectRef.current.value !== option.value) {
      const nativeSelect = nativeSelectRef.current
      nativeSelect.value = option.value
      const nativeEvent = new Event('change', { bubbles: true })
      Object.defineProperty(nativeEvent, 'target', { value: nativeSelect })
      Object.defineProperty(nativeEvent, 'currentTarget', { value: nativeSelect })
      nativeSelect.dispatchEvent(nativeEvent)
      onChange?.({ ...nativeEvent, target: nativeSelect, currentTarget: nativeSelect } as unknown as ChangeEvent<HTMLSelectElement>)
    }
    closeMenu(true)
  }, [closeMenu, onChange])

  const moveHighlight = useCallback((direction: 1 | -1) => {
    setHighlightedIndex((current) => findEnabledOptionIndex(filteredOptions, current + direction, direction))
  }, [filteredOptions])

  const handleKeyDown = useCallback((event: ReactKeyboardEvent<HTMLButtonElement | HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      closeMenu(true)
      return
    }
    if (event.key === 'Tab') {
      closeMenu()
      return
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!isOpen) openMenu()
      else moveHighlight(event.key === 'ArrowDown' ? 1 : -1)
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (!isOpen) openMenu()
      else {
        const option = filteredOptions[highlightedIndex]
        if (option) selectOption(option)
      }
    }
  }, [closeMenu, filteredOptions, highlightedIndex, isOpen, moveHighlight, openMenu, selectOption])

  const setNativeSelectRef = useCallback((element: HTMLSelectElement | null) => {
    nativeSelectRef.current = element
    assignSelectRef(forwardedRef, element)
  }, [forwardedRef])

  useEffect(() => {
    if (!isOpen) {
      setDropdownPosition(null)
      return
    }
    updatePosition()
    const handleScroll = (event: Event) => {
      const target = event.target
      if (target instanceof Node && menuRef.current?.contains(target)) return
      updatePosition()
    }
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', handleScroll, true)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', handleScroll, true)
    }
  }, [isOpen, updatePosition])

  useEffect(() => {
    if (!isOpen) return
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target
      if (target instanceof Node && !triggerRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        closeMenu()
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [closeMenu, isOpen])

  useEffect(() => {
    if (isOpen && showSearch) searchInputRef.current?.focus()
  }, [isOpen, showSearch])

  useEffect(() => {
    setHighlightedIndex((current) => findEnabledOptionIndex(filteredOptions, Math.min(current, Math.max(filteredOptions.length - 1, 0)), 1))
  }, [filteredOptions])

  useEffect(() => {
    if (!isOpen || !optionsListRef.current) return
    const activeOption = optionsListRef.current.children.item(highlightedIndex)
    if (activeOption instanceof HTMLElement) activeOption.scrollIntoView({ block: 'nearest' })
  }, [highlightedIndex, isOpen, filteredOptions.length])

  useLayoutEffect(() => {
    if (!isOpen || !dropdownPosition || !menuRef.current || !triggerRef.current) return
    const rect = triggerRef.current.getBoundingClientRect()
    const menuHeight = menuRef.current.getBoundingClientRect().height
    const spaceBelow = window.innerHeight - rect.bottom - 8
    const spaceAbove = rect.top - 8
      const opensAbove = spaceBelow < Math.min(280, 200) && spaceAbove > spaceBelow
    const top = opensAbove ? rect.top - menuHeight - 4 : rect.bottom + 4
    if (Math.abs(top - dropdownPosition.top) > 1) {
      setDropdownPosition((current) => current ? { ...current, top } : current)
    }
  }, [dropdownPosition, isOpen])

  const optionIndex = Math.min(highlightedIndex, Math.max(filteredOptions.length - 1, 0))

  return (
    <div className={`select-input ${className}`.trim()}>
      <div className="select-input__control-wrap">
        <select
          ref={setNativeSelectRef}
          id={`${inputId}-native`}
          name={name}
          required={required}
          disabled={disabled}
          value={value}
          onChange={() => {}}
          onBlur={onBlur}
          tabIndex={-1}
          aria-hidden="true"
          className="select-input__native"
        >
          {normalizedOptions.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>
          ))}
        </select>
        <button
          ref={triggerRef}
          id={inputId}
          type="button"
          className={`select-input__trigger select-input__trigger--${variant}${isOpen ? ' select-input__trigger--open' : ''}`}
          onClick={() => { if (isOpen) closeMenu(); else openMenu() }}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          role="combobox"
          aria-label={ariaLabel}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-activedescendant={isOpen && filteredOptions[optionIndex] ? `${inputId}-option-${optionIndex}` : undefined}
          aria-required={required || undefined}
          aria-disabled={disabled || undefined}
        >
          <span className={`select-input__value${displayLabel ? '' : ' select-input__value--placeholder'}`} title={displayLabel || placeholder}>
            {displayLabel || placeholder}
          </span>
          {isOpen ? <ChevronUp className="select-input__icon" size={16} aria-hidden="true" /> : <ChevronDown className="select-input__icon" size={16} aria-hidden="true" />}
        </button>
      </div>
      {isOpen && !disabled && dropdownPosition && createPortal(
        <div
          ref={menuRef}
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel ?? placeholder}
          className="select-input__menu"
          style={{ top: dropdownPosition.top, left: dropdownPosition.left, width: dropdownPosition.width, maxHeight: dropdownPosition.maxHeight }}
        >
          {showSearch && (
            <div className="select-input__search-wrap">
              <div className="select-input__search-control">
                <Search size={16} aria-hidden="true" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Search..."
                  aria-label={`Search ${ariaLabel ?? placeholder}`}
                  className="select-input__search"
                />
              </div>
            </div>
          )}
          <div ref={optionsListRef} className="select-input__options" style={{ maxHeight: showSearch ? dropdownPosition.maxHeight - 68 : dropdownPosition.maxHeight }}>
            {filteredOptions.length === 0 ? (
              <div className="select-input__empty">No options found</div>
            ) : filteredOptions.map((option, index) => {
              const selected = value === option.value
              return (
                <button
                  key={option.value}
                  id={`${inputId}-option-${index}`}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  disabled={option.disabled}
                  className={`select-input__option${selected ? ' select-input__option--selected' : ''}${highlightedIndex === index ? ' select-input__option--highlighted' : ''}`}
                  onClick={() => selectOption(option)}
                  onMouseEnter={() => setHighlightedIndex(index)}
                >
                  <span className="select-input__option-copy">
                    <span className="select-input__option-label" title={option.label}>{option.label}</span>
                    {option.supportingText && <span className="select-input__option-supporting" title={option.supportingText}>{option.supportingText}</span>}
                  </span>
                  {typeof option.count === 'number' && <span className="select-input__count">{option.count}</span>}
                  {selected && <Check className="select-input__check" size={16} aria-hidden="true" />}
                </button>
              )
            })}
          </div>
        </div>,
        document.body,
      )}
    </div>
  )
})

Select.displayName = 'Select'
