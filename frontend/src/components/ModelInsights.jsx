import { formatINR, formatModelName } from '../utils/format.js'
import { ChartBarIcon } from './Icons.jsx'

function MetricCard({ label, value, hint }) {
  return (
    <div className="surface-card p-4">
      <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{label}</p>
      <p className="mt-1.5 font-display text-2xl font-extrabold text-slate-900 tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{hint}</p>
    </div>
  )
}

export default function ModelInsights({ modelInfo, options, citiesSummary, onPickLocality, error }) {
  if (error) {
    return (
      <div className="surface-card p-6 text-sm text-rose-700">
        Could not load model metrics: {error}
      </div>
    )
  }

  if (!modelInfo) {
    return (
      <div className="surface-card p-6 text-sm text-slate-500">
        Loading model metrics and benchmarks…
      </div>
    )
  }

  const comparisonEntries = Object.entries(modelInfo.comparison ?? {}).sort(
    ([, a], [, b]) => a.mae - b.mae,
  )
  const maxMae = Math.max(...comparisonEntries.map(([, m]) => m.mae), 1)
  const totalLocalities = options
    ? Object.values(options.localities).reduce((sum, list) => sum + list.length, 0)
    : 0
  const citySummaryMap = Object.fromEntries(
    (citiesSummary?.cities ?? []).map((item) => [item.city, item]),
  )

  return (
    <div className="space-y-6">
      {/* Active model banner */}
      <section className="surface-card flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800">
            <ChartBarIcon className="h-3.5 w-3.5" />
            Active Production Model
          </span>
          <h2 className="mt-2 font-display text-2xl font-extrabold text-slate-900">
            {formatModelName(modelInfo.model)}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Selected automatically by lowest validation MAE against Random Forest, a 4-layer Neural
            Network, and a median baseline.
          </p>
        </div>

        <div className="rounded-xl border border-teal-200 bg-teal-50/60 px-4 py-3 text-right">
          <p className="text-xs font-semibold text-teal-800 uppercase">Range Coverage</p>
          <p className="font-display text-2xl font-extrabold text-teal-900 tabular-nums">
            {(modelInfo.range_coverage * 100).toFixed(1)}%
          </p>
          <p className="text-[11px] text-teal-700">Calibrated ~80% interval</p>
        </div>
      </section>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="R² Score"
          value={modelInfo.r2.toFixed(3)}
          hint={`${(modelInfo.r2 * 100).toFixed(1)}% variance explained`}
        />
        <MetricCard
          label="Mean Absolute Error"
          value={formatINR(modelInfo.mae)}
          hint="Average error on held-out test set"
        />
        <MetricCard
          label="RMSE"
          value={formatINR(modelInfo.rmse)}
          hint="Root mean squared error"
        />
        <MetricCard
          label="Median APE"
          value={`${(modelInfo.median_ape * 100).toFixed(1)}%`}
          hint="Typical percentage error"
        />
      </div>

      {/* 4-Model Comparison */}
      <section className="surface-card p-5 sm:p-6">
        <h3 className="text-base font-bold text-slate-900">Model Benchmark Comparison</h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Validation split comparison (lower MAE / RMSE / APE is better; higher R² is better)
        </p>

        <div className="mt-5 space-y-3">
          {comparisonEntries.map(([key, metrics]) => {
            const isWinner = key === modelInfo.model
            const barWidth = Math.max(8, Math.round((metrics.mae / maxMae) * 100))
            return (
              <div
                key={key}
                className={`rounded-xl border p-3.5 ${
                  isWinner
                    ? 'border-teal-300 bg-teal-50/40'
                    : 'border-slate-200/80 bg-slate-50/40'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {formatModelName(key)}
                    </span>
                    {isWinner && (
                      <span className="rounded-full bg-teal-700 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">
                        Selected
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums">
                    <span>
                      MAE: <strong className="text-slate-900">{formatINR(metrics.mae)}</strong>
                    </span>
                    <span>
                      RMSE: <strong className="text-slate-900">{formatINR(metrics.rmse)}</strong>
                    </span>
                    <span>
                      R²: <strong className="text-slate-900">{metrics.r2.toFixed(3)}</strong>
                    </span>
                    <span>
                      Med APE:{' '}
                      <strong className="text-slate-900">
                        {(metrics.median_ape * 100).toFixed(1)}%
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                  <div
                    className={`h-full rounded-full ${isWinner ? 'bg-teal-600' : 'bg-slate-400'}`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* City Coverage + Top Localities */}
      {options && (
        <section className="surface-card p-5 sm:p-6">
          <div>
            <h3 className="text-base font-bold text-slate-900">Supported Cities & Top Hotspots</h3>
            <p className="text-xs text-slate-500">
              {totalLocalities.toLocaleString('en-IN')} localities indexed across{' '}
              {options.cities.length} Indian metros. Click any hotspot to estimate its rent.
            </p>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {options.cities.map((city) => {
              const count = options.localities[city]?.length ?? 0
              const summary = citySummaryMap[city]
              return (
                <div
                  key={city}
                  className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-slate-900">{city}</p>
                      <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                        {count} areas
                      </span>
                    </div>
                    {summary ? (
                      <p className="mt-1 text-lg font-extrabold text-teal-800 tabular-nums">
                        {formatINR(summary.median_rent)}
                        <span className="ml-1 text-[11px] font-normal text-slate-500">median</span>
                      </p>
                    ) : (
                      <p className="mt-1 text-xl font-extrabold text-teal-800 tabular-nums">{count}</p>
                    )}
                  </div>

                  {summary?.top_localities?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1 border-t border-slate-200/70 pt-2.5">
                      {summary.top_localities.slice(0, 4).map((loc) => (
                        <button
                          key={loc.locality}
                          type="button"
                          onClick={() => onPickLocality?.(city, loc.locality)}
                          className="cursor-pointer rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200 transition hover:bg-teal-50 hover:text-teal-800 hover:ring-teal-300"
                        >
                          {loc.locality}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}
