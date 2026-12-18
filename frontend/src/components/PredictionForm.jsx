import LocalityCombobox from './LocalityCombobox.jsx'
import { BuildingIcon, HomeIcon, SparklesIcon, VillaIcon } from './Icons.jsx'

const AREA_PRESETS = [550, 900, 1200, 1800, 2500]

const STEPPER_FIELDS = [
  { name: 'beds', label: 'Bedrooms', min: 1, max: 10 },
  { name: 'bathrooms', label: 'Bathrooms', min: 0, max: 10 },
  { name: 'balconies', label: 'Balconies', min: 0, max: 10 },
]

function propertyIcon(type) {
  if (type === 'House') return <HomeIcon className="h-4 w-4" />
  if (type === 'Villa') return <VillaIcon className="h-4 w-4" />
  return <BuildingIcon className="h-4 w-4" />
}

export default function PredictionForm({ options, form, loading, onChangeField, onSubmit }) {
  const localities = options.localities[form.city] ?? []
  const areaNum = Math.min(10000, Math.max(100, Number(form.area) || 100))

  function stepValue(name, delta, min, max) {
    const current = Number(form[name]) || 0
    const next = Math.min(max, Math.max(min, current + delta))
    onChangeField(name, String(next))
  }

  return (
    <form className="surface-card p-5 sm:p-6" onSubmit={onSubmit}>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Property details</h2>
          <p className="text-xs text-slate-500">Configure home specs to estimate monthly rent</p>
        </div>
        <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700">
          {options.cities.length} Cities
        </span>
      </div>

      <fieldset disabled={loading} className="space-y-5">
        {/* City Pills */}
        <div>
          <span className="mb-2 block text-xs font-semibold tracking-wide text-slate-600 uppercase">
            City
          </span>
          <div className="flex flex-wrap gap-2">
            {options.cities.map((city) => {
              const active = form.city === city
              const count = options.localities[city]?.length ?? 0
              return (
                <button
                  key={city}
                  type="button"
                  onClick={() => onChangeField('city', city)}
                  className={`cursor-pointer rounded-xl border px-3 py-2 text-left transition ${
                    active
                      ? 'border-teal-600 bg-teal-600 text-white shadow-xs'
                      : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <span className="block text-sm font-semibold leading-tight">{city}</span>
                  <span
                    className={`block text-[11px] tabular-nums ${
                      active ? 'text-teal-100' : 'text-slate-400'
                    }`}
                  >
                    {count} areas
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Searchable Locality */}
        <LocalityCombobox
          city={form.city}
          localities={localities}
          value={form.locality}
          onChange={(val) => onChangeField('locality', val)}
          disabled={loading}
        />

        {/* Property Type & Furnishing */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <span className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-600 uppercase">
              Property Type
            </span>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
              {options.property_types.map((type) => {
                const active = form.property_type === type
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => onChangeField('property_type', type)}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition ${
                      active
                        ? 'bg-white text-teal-800 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {propertyIcon(type)}
                    <span>{type}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-600 uppercase">
              Furnishing
            </span>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
              {options.furnishing.map((f) => {
                const active = form.furnishing === f
                const shortLabel = f === 'Semi-Furnished' ? 'Semi' : f === 'Unfurnished' ? 'Unfurn.' : f
                return (
                  <button
                    key={f}
                    type="button"
                    title={f}
                    onClick={() => onChangeField('furnishing', f)}
                    className={`cursor-pointer truncate rounded-lg px-2 py-2 text-xs font-semibold transition ${
                      active
                        ? 'bg-white text-teal-800 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span className="sm:hidden">{shortLabel}</span>
                    <span className="hidden sm:inline">{f === 'Semi-Furnished' ? 'Semi' : f}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Built-up Area */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
          <div className="mb-2 flex items-center justify-between gap-3">
            <label htmlFor="area-input" className="text-xs font-semibold tracking-wide text-slate-600 uppercase">
              Built-up Area (sq ft)
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="area-input"
                type="number"
                min={100}
                max={10000}
                step={10}
                required
                value={form.area}
                onChange={(e) => onChangeField('area', e.target.value)}
                className="w-24 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-right text-sm font-semibold text-slate-900 tabular-nums outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/15"
              />
              <span className="text-xs text-slate-500">sq ft</span>
            </div>
          </div>

          <input
            type="range"
            aria-label="Area slider"
            min={100}
            max={5000}
            step={50}
            value={Math.min(5000, areaNum)}
            onChange={(e) => onChangeField('area', e.target.value)}
            className="smart-slider w-full"
          />

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap gap-1.5">
              {AREA_PRESETS.map((sq) => {
                const active = Number(form.area) === sq
                return (
                  <button
                    key={sq}
                    type="button"
                    onClick={() => onChangeField('area', String(sq))}
                    className={`cursor-pointer rounded-md px-2 py-0.5 text-[11px] font-medium tabular-nums transition ${
                      active
                        ? 'bg-teal-700 text-white'
                        : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {sq} sq ft
                  </button>
                )
              })}
            </div>
            <span className="text-[11px] text-slate-400">Range: 100 – 10,000</span>
          </div>
        </div>

        {/* Rooms Stepper Grid */}
        <div className="grid grid-cols-3 gap-2.5">
          {STEPPER_FIELDS.map(({ name, label, min, max }) => {
            const val = Number(form[name]) || 0
            return (
              <div
                key={name}
                className="rounded-xl border border-slate-200/80 bg-white p-2.5 text-center"
              >
                <span className="block text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                  {label}
                </span>
                <div className="mt-2 flex items-center justify-between gap-1">
                  <button
                    type="button"
                    aria-label={`Decrease ${label}`}
                    disabled={val <= min}
                    onClick={() => stepValue(name, -1, min, max)}
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-sm font-bold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    −
                  </button>
                  <span className="text-base font-bold text-slate-900 tabular-nums">{val}</span>
                  <button
                    type="button"
                    aria-label={`Increase ${label}`}
                    disabled={val >= max}
                    onClick={() => stepValue(name, 1, min, max)}
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-sm font-bold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 focus:ring-4 focus:ring-teal-500/20 disabled:cursor-wait disabled:opacity-70"
        >
          {loading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              <span>Calculating estimate…</span>
            </>
          ) : (
            <>
              <SparklesIcon className="h-4 w-4" />
              <span>Estimate Monthly Rent</span>
            </>
          )}
        </button>
      </fieldset>
    </form>
  )
}
