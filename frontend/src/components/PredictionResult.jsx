import { useState } from 'react'
import { formatAnnualLakhs, formatINR, formatPercentDiff } from '../utils/format.js'
import { AlertTriangleIcon, MapPinIcon, SlidersIcon, SparklesIcon } from './Icons.jsx'

function RangeGauge({ data }) {
  const minVal = Math.min(data.low, data.locality_median, data.city_median) * 0.88
  const maxVal = Math.max(data.high, data.locality_median, data.city_median) * 1.08
  const span = Math.max(maxVal - minVal, 1)
  const pct = (v) => Math.min(98, Math.max(2, ((v - minVal) / span) * 100))

  const lowPct = pct(data.low)
  const highPct = pct(data.high)
  const rentPct = pct(data.rent)
  const locPct = pct(data.locality_median)
  const cityPct = pct(data.city_median)

  return (
    <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-4">
      <div className="mb-3 flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-700">Calibrated 80% Market Range</span>
        <span className="font-medium text-slate-500 tabular-nums">
          {formatINR(data.low)} – {formatINR(data.high)}
        </span>
      </div>

      <div className="relative h-8 pt-3">
        <div className="h-2.5 w-full rounded-full bg-slate-200" />

        <div
          className="absolute top-3 h-2.5 rounded-full bg-teal-500/25 ring-1 ring-teal-500/40"
          style={{ left: `${lowPct}%`, width: `${Math.max(highPct - lowPct, 4)}%` }}
        />

        <div
          title={`City median: ${formatINR(data.city_median)}`}
          className="absolute top-1.5 h-5 w-0.5 -translate-x-1/2 bg-slate-500"
          style={{ left: `${cityPct}%` }}
        />

        <div
          title={`Locality median: ${formatINR(data.locality_median)}`}
          className="absolute top-1.5 h-5 w-0.5 -translate-x-1/2 bg-amber-500"
          style={{ left: `${locPct}%` }}
        />

        <div
          title={`Predicted rent: ${formatINR(data.rent)}`}
          className="absolute top-1.5 h-5 w-5 -translate-x-1/2 rounded-full border-2 border-white bg-teal-700 shadow-sm"
          style={{ left: `${rentPct}%` }}
        />
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-teal-700" />
          Estimate ({formatINR(data.rent)})
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-0.5 bg-amber-500" />
          Locality median ({formatINR(data.locality_median)})
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-0.5 bg-slate-500" />
          City median ({formatINR(data.city_median)})
        </span>
      </div>
    </div>
  )
}

function BenchmarkCard({ title, subtitle, value, rent }) {
  const { label, tone } = formatPercentDiff(rent, value)
  const badgeStyle =
    tone === 'above'
      ? 'bg-amber-50 text-amber-800 ring-amber-200'
      : tone === 'below'
        ? 'bg-emerald-50 text-emerald-800 ring-emerald-200'
        : 'bg-slate-100 text-slate-700 ring-slate-200'

  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-slate-700">{title}</p>
          <p className="text-[11px] text-slate-400">{subtitle}</p>
        </div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${badgeStyle}`}>
          {label}
        </span>
      </div>
      <p className="mt-2 text-lg font-bold text-slate-900 tabular-nums">{formatINR(value)}</p>
    </div>
  )
}

const WHATIF_TABS = [
  { key: 'by_furnishing', field: 'furnishing', label: 'Furnishing' },
  { key: 'by_area', field: 'area', label: 'Area (±20%)' },
  { key: 'by_beds', field: 'beds', label: 'Bedrooms' },
]

function WhatIfPanel({ whatIf, onApplyScenario }) {
  const [dimension, setDimension] = useState('by_furnishing')
  const activeTab = WHATIF_TABS.find((t) => t.key === dimension) ?? WHATIF_TABS[0]
  const scenarios = whatIf?.[activeTab.key] ?? []

  if (!whatIf || !scenarios.length) return null

  return (
    <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <SlidersIcon className="h-4 w-4 text-teal-700" />
          <h3 className="text-xs font-bold tracking-wide text-slate-800 uppercase">
            What-If Rent Impact
          </h3>
        </div>

        <div className="flex rounded-lg bg-slate-200/70 p-0.5">
          {WHATIF_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setDimension(t.key)}
              className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                dimension === t.key
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {scenarios.map((item) => {
          const sign = item.delta_rent > 0 ? '+' : item.delta_rent < 0 ? '−' : ''
          const absDelta = Math.abs(item.delta_rent)
          const deltaTone =
            item.delta_rent > 0
              ? 'text-amber-700'
              : item.delta_rent < 0
                ? 'text-emerald-700'
                : 'text-slate-500'

          return (
            <button
              key={`${activeTab.field}-${item.value}`}
              type="button"
              disabled={item.is_current}
              onClick={() => onApplyScenario?.(activeTab.field, String(item.value))}
              className={`rounded-xl border p-2.5 text-left transition ${
                item.is_current
                  ? 'border-teal-500 bg-teal-50/80 ring-1 ring-teal-500/30'
                  : 'cursor-pointer border-slate-200 bg-white hover:border-teal-400 hover:bg-teal-50/30'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="truncate text-xs font-semibold text-slate-800">{item.label}</span>
                {item.is_current && (
                  <span className="rounded bg-teal-700 px-1.5 py-0.5 text-[9px] font-bold text-white uppercase">
                    Current
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm font-extrabold text-slate-900 tabular-nums">
                {formatINR(item.rent)}
              </p>
              <p className={`text-[11px] font-semibold tabular-nums ${deltaTone}`}>
                {item.is_current
                  ? 'Baseline'
                  : `${sign}${formatINR(absDelta)} (${item.delta_pct > 0 ? '+' : ''}${item.delta_pct}%)`}
              </p>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default function PredictionResult({
  data,
  whatIf,
  snapshot,
  error,
  loading,
  onApplyScenario,
}) {
  if (error) {
    return (
      <section className="surface-card p-6" aria-live="polite">
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-900">
          <AlertTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div>
            <h3 className="text-sm font-semibold">Could not estimate rent</h3>
            <p className="mt-1 text-sm text-rose-800">{error}</p>
          </div>
        </div>
      </section>
    )
  }

  if (loading) {
    return (
      <section className="surface-card p-6" aria-live="polite">
        <div className="animate-pulse space-y-4">
          <div className="h-4 w-32 rounded bg-slate-200" />
          <div className="h-10 w-52 rounded bg-slate-200" />
          <div className="h-24 w-full rounded-xl bg-slate-100" />
          <div className="grid grid-cols-2 gap-3">
            <div className="h-20 rounded-xl bg-slate-100" />
            <div className="h-20 rounded-xl bg-slate-100" />
          </div>
        </div>
      </section>
    )
  }

  if (!data) {
    return (
      <section className="surface-card flex flex-col justify-between p-6" aria-live="polite">
        <div>
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <SparklesIcon className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900">Ready to estimate</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            Pick a city and locality on the left—or click one of the quick sample homes above—to get
            an ML-predicted monthly rent, market range, and what-if impact scenarios.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
              <p className="font-semibold text-slate-800">80% Confidence Band</p>
              <p className="mt-1 text-slate-500">Expected low-to-high market range for your specs</p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
              <p className="font-semibold text-slate-800">What-If Scenarios</p>
              <p className="mt-1 text-slate-500">See how furnishing, area, and BHK shift rent</p>
            </div>
          </div>
        </div>

        <p className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-500">
          Predictions are statistical estimates from historical listings, not formal brokerage quotes.
        </p>
      </section>
    )
  }

  const count = data.locality_listings

  return (
    <section className="surface-card p-5 sm:p-6" aria-live="polite">
      {snapshot && (
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-800">
            <MapPinIcon className="h-3.5 w-3.5 text-teal-700" />
            {snapshot.locality}, {snapshot.city}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium">
            {snapshot.beds} BHK {snapshot.property_type} · {snapshot.area} sq ft · {snapshot.furnishing}
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Estimated Monthly Rent
          </p>
          <p className="mt-1 font-display text-4xl font-extrabold tracking-tight text-teal-800 tabular-nums sm:text-5xl">
            {formatINR(data.rent)}
            <span className="ml-1.5 text-base font-medium text-slate-500">/ mo</span>
          </p>
        </div>

        <div className="flex flex-col items-start gap-1 sm:items-end">
          <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-800 tabular-nums">
            {formatINR(data.rent_per_sqft)} / sq ft
          </span>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            Approx. {formatAnnualLakhs(data.rent)}
          </span>
        </div>
      </div>

      <div className="mt-5">
        <RangeGauge data={data} />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <BenchmarkCard
          title="Locality Median"
          subtitle={`Based on ${count} ${count === 1 ? 'listing' : 'listings'}`}
          value={data.locality_median}
          rent={data.rent}
        />
        <BenchmarkCard
          title="City Median"
          subtitle={snapshot?.city ? `All listings in ${snapshot.city}` : 'City-wide median'}
          value={data.city_median}
          rent={data.rent}
        />
      </div>

      <WhatIfPanel whatIf={whatIf} onApplyScenario={onApplyScenario} />

      {count < 5 && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
          <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>
            Only <strong>{count}</strong> {count === 1 ? 'listing' : 'listings'} available in this
            locality, so the estimate has wider uncertainty.
          </p>
        </div>
      )}

      <p className="mt-5 border-t border-slate-100 pt-3.5 text-xs text-slate-500">
        Estimates only — based on historical Indian rental listings, not guaranteed market quotes.
      </p>
    </section>
  )
}
