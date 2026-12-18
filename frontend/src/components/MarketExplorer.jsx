import { useEffect, useState } from 'react'
import { apiRequest, formatINR } from '../utils/format.js'
import { ArrowRightIcon, CompassIcon, MapPinIcon, SearchIcon } from './Icons.jsx'

const SORT_OPTIONS = [
  { value: 'listings', label: 'Most listings' },
  { value: 'median_rent_desc', label: 'Highest median rent' },
  { value: 'median_rent_asc', label: 'Lowest median rent' },
  { value: 'name', label: 'Locality A–Z' },
]

const MIN_LISTING_OPTIONS = [
  { value: 1, label: 'All localities' },
  { value: 5, label: '5+ listings (reliable)' },
  { value: 15, label: '15+ listings' },
  { value: 30, label: '30+ listings' },
]

export default function MarketExplorer({ citiesSummary, summaryError, onPickLocality }) {
  const [city, setCity] = useState('')
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [minListings, setMinListings] = useState(5)
  const [sort, setSort] = useState('listings')
  const [resultState, setResultState] = useState({ key: '', data: null, error: '' })

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 200)
    return () => clearTimeout(timer)
  }, [query])

  const requestKey = `${city}|${debouncedQuery.trim()}|${minListings}|${sort}`

  useEffect(() => {
    let cancelled = false
    const params = new URLSearchParams({
      min_listings: String(minListings),
      sort,
      limit: '60',
    })
    if (city) params.set('city', city)
    if (debouncedQuery.trim()) params.set('q', debouncedQuery.trim())

    apiRequest(`/api/localities?${params.toString()}`)
      .then((res) => {
        if (!cancelled) setResultState({ key: requestKey, data: res, error: '' })
      })
      .catch((err) => {
        if (!cancelled) setResultState({ key: requestKey, data: null, error: err.message })
      })

    return () => {
      cancelled = true
    }
  }, [city, debouncedQuery, minListings, sort, requestKey])

  const loading = resultState.key !== requestKey
  const data = resultState.data
  const error = resultState.error

  return (
    <div className="space-y-6">
      {/* City Summary Strip */}
      <section className="surface-card p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <CompassIcon className="h-4 w-4 text-teal-700" />
              <h2 className="text-lg font-bold text-slate-900">City & Locality Market Explorer</h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Click a city card to filter localities, or pick any area to launch a rent estimate.
            </p>
          </div>
          {city && (
            <button
              type="button"
              onClick={() => setCity('')}
              className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Show all cities
            </button>
          )}
        </div>

        {summaryError ? (
          <p className="text-sm text-rose-700">{summaryError}</p>
        ) : !citiesSummary ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {citiesSummary.cities.map((c) => {
              const active = city === c.city
              return (
                <button
                  key={c.city}
                  type="button"
                  onClick={() => setCity((prev) => (prev === c.city ? '' : c.city))}
                  className={`cursor-pointer rounded-xl border p-3.5 text-left transition ${
                    active
                      ? 'border-teal-600 bg-teal-50/70 ring-1 ring-teal-600/30'
                      : 'border-slate-200/80 bg-slate-50/60 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">{c.city}</span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200 tabular-nums">
                      {c.locality_count} areas
                    </span>
                  </div>
                  <p className="mt-2 font-display text-xl font-extrabold text-teal-800 tabular-nums">
                    {formatINR(c.median_rent)}
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    City median · {c.total_listings.toLocaleString('en-IN')} listings
                  </p>
                </button>
              )
            })}
          </div>
        )}
      </section>

      {/* Filters + Results Table */}
      <section className="surface-card p-5 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative lg:col-span-2">
            <label htmlFor="explorer-search" className="sr-only">
              Search locality
            </label>
            <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400">
              <SearchIcon className="h-4 w-4" />
            </span>
            <input
              id="explorer-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search locality name (e.g., Andheri, Whitefield, Kharadi)…"
              className="field-input pl-10"
            />
          </div>

          <select
            aria-label="Minimum listings filter"
            value={minListings}
            onChange={(e) => setMinListings(Number(e.target.value))}
            className="field-input"
          >
            {MIN_LISTING_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort localities"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="field-input"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
          <span>
            {loading
              ? 'Searching localities…'
              : data
                ? `Showing ${data.returned} of ${data.total_matches.toLocaleString('en-IN')} matching localities`
                : 'Ready'}
          </span>
          {city && <span className="font-semibold text-teal-800">Filtered: {city}</span>}
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
            {error}
          </div>
        )}

        {!error && data && data.items.length === 0 && !loading && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
            No localities matched your filters. Try lowering the minimum listings filter or clearing
            the search query.
          </div>
        )}

        {!error && data && data.items.length > 0 && (
          <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200/80">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                  <th className="px-4 py-3">Locality</th>
                  <th className="px-3 py-3">City</th>
                  <th className="px-3 py-3 text-right">Median Rent</th>
                  <th className="px-3 py-3 text-right">vs City Median</th>
                  <th className="px-3 py-3 text-right">Listings</th>
                  <th className="px-4 py-3 text-right">Estimate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {data.items.map((item) => {
                  const ratioTone =
                    item.vs_city_ratio >= 1.15
                      ? 'bg-amber-50 text-amber-800'
                      : item.vs_city_ratio <= 0.85
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'bg-slate-100 text-slate-700'

                  return (
                    <tr key={`${item.city}-${item.locality}`} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPinIcon className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                          <span>{item.locality}</span>
                        </span>
                      </td>
                      <td className="px-3 py-3 text-slate-600">{item.city}</td>
                      <td className="px-3 py-3 text-right font-bold text-slate-900 tabular-nums">
                        {formatINR(item.median_rent)}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${ratioTone}`}
                        >
                          {item.vs_city_ratio.toFixed(2)}×
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right text-slate-600 tabular-nums">
                        {item.listings}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onPickLocality(item.city, item.locality)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-700 hover:text-white"
                        >
                          <span>Estimate</span>
                          <ArrowRightIcon className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
