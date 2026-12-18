import { useMemo, useState } from 'react'
import { formatINR } from '../utils/format.js'
import { HistoryIcon, XIcon } from './Icons.jsx'

export default function RecentEstimates({ items, onSelect, onRemove, onClear }) {
  const [view, setView] = useState('cards')

  const bestMarkers = useMemo(() => {
    if (items.length < 2) return { cheapestId: null, bestValueId: null }
    let cheapest = items[0]
    let bestValue = items[0]
    for (const item of items) {
      if (item.result.rent < cheapest.result.rent) cheapest = item
      if (item.result.rent_per_sqft < bestValue.result.rent_per_sqft) bestValue = item
    }
    return { cheapestId: cheapest.id, bestValueId: bestValue.id }
  }, [items])

  if (!items.length) return null

  return (
    <section className="surface-card p-5">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <HistoryIcon className="h-4 w-4 text-teal-700" />
          <h3 className="text-sm font-bold text-slate-900">Recent Comparisons</h3>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums">
            {items.length}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {items.length >= 2 && (
            <div className="flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setView('cards')}
                className={`cursor-pointer rounded-md px-2.5 py-1 transition ${
                  view === 'cards' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600'
                }`}
              >
                Cards
              </button>
              <button
                type="button"
                onClick={() => setView('table')}
                className={`cursor-pointer rounded-md px-2.5 py-1 transition ${
                  view === 'table' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600'
                }`}
              >
                Compare Table
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onClear}
            className="cursor-pointer text-xs font-medium text-slate-500 transition hover:text-rose-600"
          >
            Clear all
          </button>
        </div>
      </div>

      {view === 'table' && items.length >= 2 ? (
        <div className="overflow-x-auto rounded-xl border border-slate-200/80">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                <th className="px-3.5 py-2.5">Location</th>
                <th className="px-3 py-2.5">Specs</th>
                <th className="px-3 py-2.5">Furnishing</th>
                <th className="px-3 py-2.5 text-right">Est. Rent</th>
                <th className="px-3 py-2.5 text-right">80% Range</th>
                <th className="px-3 py-2.5 text-right">₹/sq ft</th>
                <th className="px-3 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {items.map((item) => {
                const isCheapest = item.id === bestMarkers.cheapestId
                const isBestValue = item.id === bestMarkers.bestValueId
                return (
                  <tr key={item.id} className="hover:bg-slate-50/80">
                    <td className="px-3.5 py-2.5">
                      <button
                        type="button"
                        onClick={() => onSelect(item)}
                        className="cursor-pointer text-left font-semibold text-teal-800 hover:underline"
                      >
                        {item.input.locality}
                      </button>
                      <span className="block text-[11px] text-slate-500">{item.input.city}</span>
                    </td>
                    <td className="px-3 py-2.5 text-slate-700 tabular-nums">
                      {item.input.beds} BHK {item.input.property_type} · {item.input.area} sq ft
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">{item.input.furnishing}</td>
                    <td className="px-3 py-2.5 text-right font-bold text-slate-900 tabular-nums">
                      {formatINR(item.result.rent)}
                      {isCheapest && (
                        <span className="ml-1.5 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                          Lowest
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right text-slate-500 tabular-nums">
                      {formatINR(item.result.low)} – {formatINR(item.result.high)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-medium text-slate-700 tabular-nums">
                      {formatINR(item.result.rent_per_sqft)}
                      {isBestValue && (
                        <span className="ml-1.5 rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-700">
                          Best/sf
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        aria-label={`Remove ${item.input.locality}`}
                        onClick={() => onRemove(item.id)}
                        className="cursor-pointer rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                      >
                        <XIcon className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const isCheapest = item.id === bestMarkers.cheapestId
            const isBestValue = item.id === bestMarkers.bestValueId
            return (
              <div
                key={item.id}
                className="group relative flex flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 transition hover:border-teal-300 hover:bg-white"
              >
                <button
                  type="button"
                  aria-label={`Remove ${item.input.locality} estimate`}
                  onClick={() => onRemove(item.id)}
                  className="absolute top-2 right-2 cursor-pointer rounded-md p-1 text-slate-400 opacity-70 transition hover:bg-slate-200/70 hover:text-slate-700 group-hover:opacity-100"
                >
                  <XIcon className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => onSelect(item)}
                  className="cursor-pointer pr-6 text-left"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="truncate text-sm font-bold text-slate-900">{item.input.locality}</p>
                    {isCheapest && (
                      <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                        Lowest rent
                      </span>
                    )}
                    {isBestValue && !isCheapest && (
                      <span className="rounded-full bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-700">
                        Best ₹/sq ft
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    {item.input.city} · {item.input.beds} BHK {item.input.property_type} ·{' '}
                    {item.input.area} sq ft
                  </p>
                  <div className="mt-2.5 flex items-baseline justify-between gap-2">
                    <span className="text-base font-extrabold text-teal-800 tabular-nums">
                      {formatINR(item.result.rent)}
                      <span className="text-[11px] font-normal text-slate-500">/mo</span>
                    </span>
                    <span className="text-[11px] text-slate-500 tabular-nums">
                      {formatINR(item.result.rent_per_sqft)}/sq ft
                    </span>
                  </div>
                </button>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
