import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckIcon, ChevronDownIcon, MapPinIcon, SearchIcon, XIcon } from './Icons.jsx'

const MAX_VISIBLE = 60

export default function LocalityCombobox({ city, localities, value, onChange, disabled }) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const containerRef = useRef(null)
  const listRef = useRef(null)

  const filtered = useMemo(() => {
    const query = value.trim().toLowerCase()
    if (!query) return localities.slice(0, MAX_VISIBLE)

    const starts = []
    const contains = []
    for (const loc of localities) {
      const lower = loc.toLowerCase()
      if (lower.startsWith(query)) starts.push(loc)
      else if (lower.includes(query)) contains.push(loc)
    }
    return [...starts, ...contains].slice(0, MAX_VISIBLE)
  }, [localities, value])

  const isExactMatch = useMemo(() => localities.includes(value), [localities, value])

  const safeActiveIndex = Math.min(activeIndex, Math.max(filtered.length - 1, 0))

  useEffect(() => {
    function handleOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  useEffect(() => {
    if (!open || !listRef.current) return
    const item = listRef.current.children[safeActiveIndex]
    if (item && item.scrollIntoView) {
      item.scrollIntoView({ block: 'nearest' })
    }
  }, [safeActiveIndex, open])

  function selectLocality(loc) {
    onChange(loc)
    setActiveIndex(0)
    setOpen(false)
  }

  function handleKeyDown(e) {
    if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setOpen(true)
      return
    }
    if (!open) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((i) => Math.min(i + 1, Math.max(filtered.length - 1, 0)))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && filtered[safeActiveIndex] && !isExactMatch) {
      e.preventDefault()
      selectLocality(filtered[safeActiveIndex])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor="locality-input" className="text-xs font-semibold tracking-wide text-slate-600 uppercase">
          Locality in {city}
        </label>
        <span className="text-xs text-slate-400 tabular-nums">{localities.length} areas</span>
      </div>

      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400">
          <SearchIcon className="h-4 w-4" />
        </span>

        <input
          id="locality-input"
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls="locality-listbox"
          aria-autocomplete="list"
          autoComplete="off"
          required
          disabled={disabled}
          value={value}
          placeholder={`Search ${city} localities (e.g., ${localities[0] ?? 'type to search'})…`}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value)
            setActiveIndex(0)
            setOpen(true)
          }}
          onKeyDown={handleKeyDown}
          className={`field-input pr-16 pl-10 ${
            value && !isExactMatch && !open ? 'border-amber-400 focus:border-amber-500' : ''
          }`}
        />

        <div className="absolute top-1/2 right-2 flex -translate-y-1/2 items-center gap-1">
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange('')
                setOpen(true)
              }}
              aria-label="Clear locality"
              className="cursor-pointer rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            >
              <XIcon className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setOpen((prev) => !prev)}
            aria-label="Toggle localities list"
            className="cursor-pointer rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <ChevronDownIcon className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {value && !isExactMatch && !open && (
        <p className="mt-1.5 text-xs text-amber-700">
          Select a matching locality from the dropdown list.
        </p>
      )}

      {open && (
        <div className="absolute z-30 mt-1.5 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-3 py-1.5 text-[11px] font-medium text-slate-500">
            <span>
              {value.trim()
                ? `${filtered.length}${filtered.length === MAX_VISIBLE ? '+' : ''} matches`
                : `Showing first ${Math.min(MAX_VISIBLE, localities.length)} of ${localities.length} localities`}
            </span>
            <span>Enter to select</span>
          </div>

          {filtered.length > 0 ? (
            <ul
              id="locality-listbox"
              ref={listRef}
              role="listbox"
              className="max-h-60 overflow-y-auto py-1"
            >
              {filtered.map((loc, idx) => {
                const selected = loc === value
                const active = idx === safeActiveIndex
                return (
                  <li
                    key={loc}
                    role="option"
                    aria-selected={selected}
                    onMouseDown={(e) => {
                      e.preventDefault()
                      selectLocality(loc)
                    }}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={`flex cursor-pointer items-center justify-between px-3.5 py-2 text-sm transition ${
                      active ? 'bg-teal-50 text-teal-900' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <MapPinIcon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-teal-600' : 'text-slate-400'}`} />
                      <span className="truncate">{loc}</span>
                    </span>
                    {selected && <CheckIcon className="h-4 w-4 shrink-0 text-teal-600" />}
                  </li>
                )
              })}
            </ul>
          ) : (
            <div className="px-4 py-5 text-center text-sm text-slate-500">
              No locality matching &ldquo;{value}&rdquo; in {city}.
            </div>
          )}
        </div>
      )}
    </div>
  )
}
