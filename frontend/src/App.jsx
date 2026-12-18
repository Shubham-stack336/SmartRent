import { useEffect, useMemo, useState } from 'react'
import {
  BrandMark,
  ChartBarIcon,
  CompassIcon,
  HomeIcon,
  MapPinIcon,
  SearchIcon,
  SparklesIcon,
} from './components/Icons.jsx'
import MarketExplorer from './components/MarketExplorer.jsx'
import ModelInsights from './components/ModelInsights.jsx'
import PredictionForm from './components/PredictionForm.jsx'
import PredictionResult from './components/PredictionResult.jsx'
import RecentEstimates from './components/RecentEstimates.jsx'
import SmartHomesShowcase from './components/SmartHomesShowcase.jsx'
import { apiRequest, formatModelName } from './utils/format.js'

const HISTORY_KEY = 'smartrent_recent_estimates_v1'
const MAX_HISTORY = 6

const SAMPLE_PRESETS = [
  {
    label: 'Andheri West · 2 BHK',
    city: 'Mumbai',
    locality: 'Andheri West',
    property_type: 'Flat',
    furnishing: 'Semi-Furnished',
    area: '950',
    beds: '2',
    bathrooms: '2',
    balconies: '1',
  },
  {
    label: 'Whitefield · 3 BHK',
    city: 'Bangalore',
    locality: 'Whitefield',
    property_type: 'Flat',
    furnishing: 'Semi-Furnished',
    area: '1450',
    beds: '3',
    bathrooms: '3',
    balconies: '2',
  },
  {
    label: 'Kharadi · 2 BHK',
    city: 'Pune',
    locality: 'Kharadi',
    property_type: 'Flat',
    furnishing: 'Furnished',
    area: '1050',
    beds: '2',
    bathrooms: '2',
    balconies: '1',
  },
  {
    label: 'Saket · 2 BHK',
    city: 'New Delhi',
    locality: 'Saket',
    property_type: 'Flat',
    furnishing: 'Semi-Furnished',
    area: '1000',
    beds: '2',
    bathrooms: '2',
    balconies: '1',
  },
  {
    label: 'Mihan · 2 BHK',
    city: 'Nagpur',
    locality: 'Mihan',
    property_type: 'Flat',
    furnishing: 'Unfurnished',
    area: '900',
    beds: '2',
    bathrooms: '2',
    balconies: '2',
  },
  {
    label: 'Kondapur · 2 BHK',
    city: 'Hyderabad',
    locality: 'Kondapur',
    property_type: 'Flat',
    furnishing: 'Semi-Furnished',
    area: '1150',
    beds: '2',
    bathrooms: '2',
    balconies: '1',
  },
  {
    label: 'Velachery · 2 BHK',
    city: 'Chennai',
    locality: 'Velachery',
    property_type: 'Flat',
    furnishing: 'Semi-Furnished',
    area: '1000',
    beds: '2',
    bathrooms: '2',
    balconies: '1',
  },
  {
    label: 'New Town · 2 BHK',
    city: 'Kolkata',
    locality: 'New Town',
    property_type: 'Flat',
    furnishing: 'Semi-Furnished',
    area: '950',
    beds: '2',
    bathrooms: '2',
    balconies: '1',
  },
  {
    label: 'Bopal · 2 BHK',
    city: 'Ahmedabad',
    locality: 'Bopal',
    property_type: 'Flat',
    furnishing: 'Semi-Furnished',
    area: '1100',
    beds: '2',
    bathrooms: '2',
    balconies: '1',
  },
]

function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export default function App() {
  const [tab, setTab] = useState('homes')
  const [selectedCityFilter, setSelectedCityFilter] = useState('')
  const [apiStatus, setApiStatus] = useState(null)
  const [options, setOptions] = useState(null)
  const [modelInfo, setModelInfo] = useState(null)
  const [modelError, setModelError] = useState('')
  const [citiesSummary, setCitiesSummary] = useState(null)
  const [summaryError, setSummaryError] = useState('')
  const [form, setForm] = useState(null)
  const [result, setResult] = useState(null)
  const [whatIf, setWhatIf] = useState(null)
  const [snapshot, setSnapshot] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [history, setHistory] = useState(loadHistory)

  useEffect(() => {
    apiRequest('/api/ready')
      .then((ready) => setApiStatus({ online: true, ready }))
      .catch(() =>
        apiRequest('/api/health')
          .then(() => setApiStatus({ online: true, ready: null }))
          .catch(() => setApiStatus({ online: false, ready: null })),
      )

    apiRequest('/api/options')
      .then((opts) => {
        setOptions(opts)
        const defaultCity = opts.cities.includes('Mumbai') ? 'Mumbai' : opts.cities[0]
        setForm({
          city: defaultCity,
          locality: '',
          property_type: opts.property_types[0],
          furnishing: opts.furnishing.includes('Semi-Furnished')
            ? 'Semi-Furnished'
            : opts.furnishing[0],
          area: '900',
          beds: '2',
          bathrooms: '2',
          balconies: '1',
        })
      })
      .catch((err) => setError(err.message))

    apiRequest('/api/model-info')
      .then((info) => setModelInfo(info))
      .catch((err) => setModelError(err.message))

    apiRequest('/api/cities/summary')
      .then((summary) => setCitiesSummary(summary))
      .catch((err) => setSummaryError(err.message))
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history))
    } catch {
      // ignore storage quota errors
    }
  }, [history])

  const validPresets = useMemo(() => {
    if (!options) return []
    return SAMPLE_PRESETS.filter(
      (p) =>
        options.cities.includes(p.city) &&
        options.localities[p.city]?.includes(p.locality) &&
        options.property_types.includes(p.property_type) &&
        options.furnishing.includes(p.furnishing),
    )
  }, [options])

  function handleFieldChange(name, value) {
    setResult(null)
    setWhatIf(null)
    setSnapshot(null)
    setError('')
    setForm((prev) => ({
      ...prev,
      [name]: value,
      ...(name === 'city' ? { locality: '' } : {}),
    }))
  }

  async function runPrediction(formValues) {
    if (!options) return
    setError('')
    setResult(null)
    setWhatIf(null)

    if (!options.localities[formValues.city]?.includes(formValues.locality)) {
      setError(`Please select a valid locality in ${formValues.city} from the suggestions.`)
      return
    }

    const payload = {
      city: formValues.city,
      locality: formValues.locality,
      property_type: formValues.property_type,
      furnishing: formValues.furnishing,
      area: Number(formValues.area),
      beds: Number(formValues.beds),
      bathrooms: Number(formValues.bathrooms),
      balconies: Number(formValues.balconies),
    }

    setLoading(true)
    try {
      const reqOptions = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
      const [predRes, whatIfRes] = await Promise.allSettled([
        apiRequest('/api/predict', reqOptions),
        apiRequest('/api/what-if', reqOptions),
      ])

      if (predRes.status === 'rejected') {
        throw predRes.reason
      }

      const prediction = predRes.value
      setResult(prediction)
      setWhatIf(whatIfRes.status === 'fulfilled' ? whatIfRes.value : null)
      setSnapshot(payload)
      setApiStatus((prev) => ({ online: true, ready: prev?.ready ?? null }))

      setHistory((prev) => {
        const key = JSON.stringify(payload)
        const filtered = prev.filter((item) => JSON.stringify(item.input) !== key)
        return [{ id: `${Date.now()}-${Math.random()}`, input: payload, result: prediction }, ...filtered].slice(
          0,
          MAX_HISTORY,
        )
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (form) runPrediction(form)
  }

  function applyPreset(preset) {
    const nextForm = {
      city: preset.city,
      locality: preset.locality,
      property_type: preset.property_type,
      furnishing: preset.furnishing,
      area: preset.area,
      beds: preset.beds,
      bathrooms: preset.bathrooms,
      balconies: preset.balconies,
    }
    setForm(nextForm)
    runPrediction(nextForm)
  }

  function handleOpenHomeInEstimator(homeForm) {
    setForm(homeForm)
    setTab('estimator')
    window.scrollTo({ top: 0, behavior: 'smooth' })
    runPrediction(homeForm)
  }

  function handleApplyScenario(field, value) {
    if (!form) return
    const nextForm = { ...form, [field]: value }
    setForm(nextForm)
    runPrediction(nextForm)
  }

  function handlePickLocalityFromExplorer(city, locality) {
    if (!form) return
    const nextForm = { ...form, city, locality }
    setForm(nextForm)
    setTab('estimator')
    window.scrollTo({ top: 0, behavior: 'smooth' })
    runPrediction(nextForm)
  }

  function selectHistoryItem(item) {
    const nextForm = {
      city: item.input.city,
      locality: item.input.locality,
      property_type: item.input.property_type,
      furnishing: item.input.furnishing,
      area: String(item.input.area),
      beds: String(item.input.beds),
      bathrooms: String(item.input.bathrooms),
      balconies: String(item.input.balconies),
    }
    setForm(nextForm)
    setError('')
    setResult(item.result)
    setSnapshot(item.input)
    apiRequest('/api/what-if', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item.input),
    })
      .then((res) => setWhatIf(res))
      .catch(() => setWhatIf(null))
  }

  function handlePillSearch() {
    if (selectedCityFilter && form) {
      setForm((prev) => ({ ...prev, city: selectedCityFilter, locality: '' }))
    }
    setTab('explorer')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const online = apiStatus?.online
  const readyInfo = apiStatus?.ready

  return (
    <div className="min-h-screen text-slate-900">
      {/* Top Translucent Pill Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200/60 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setTab('homes')}
            className="flex cursor-pointer items-center gap-2.5 text-left"
          >
            <BrandMark className="h-9 w-9 shrink-0" />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                  SmartRent
                </span>
                <span
                  title={
                    readyInfo
                      ? `${formatModelName(readyInfo.model_name)} · ${readyInfo.total_localities} areas`
                      : undefined
                  }
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    online === true
                      ? 'bg-emerald-50 text-emerald-700'
                      : online === false
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      online === true
                        ? 'bg-emerald-500'
                        : online === false
                          ? 'bg-rose-500'
                          : 'bg-slate-400'
                    }`}
                  />
                  {online === true ? 'LIVE' : online === false ? 'OFFLINE' : '…'}
                </span>
              </div>
              <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                SMART LIVING · {options ? `${options.cities.length} CITIES` : 'INDIA'}
              </p>
            </div>
          </button>

          {/* Center Floating Pill Search Bar (Desktop) */}
          <div className="hidden items-center gap-1 rounded-full border border-slate-200/90 bg-white/90 py-1 pr-1 pl-3 shadow-xs backdrop-blur-md lg:flex">
            <MapPinIcon className="h-3.5 w-3.5 text-slate-400" />
            <select
              aria-label="Quick city filter"
              value={selectedCityFilter}
              onChange={(e) => {
                setSelectedCityFilter(e.target.value)
                if (tab !== 'homes') setTab('homes')
              }}
              className="cursor-pointer bg-transparent px-1.5 py-1 text-xs font-semibold text-slate-800 outline-none"
            >
              <option value="">All Indian Cities</option>
              {(options?.cities ?? []).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <span className="h-4 w-px bg-slate-200" />

            <span className="px-2.5 text-xs font-medium text-slate-500">
              {readyInfo ? `${readyInfo.total_localities.toLocaleString('en-IN')} areas` : '118k+ listings'}
            </span>

            <span className="h-4 w-px bg-slate-200" />

            <span className="px-2.5 text-xs font-medium text-slate-500">1–4 BHK</span>

            <button
              type="button"
              onClick={handlePillSearch}
              aria-label="Search market localities"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-slate-900 text-white transition hover:bg-slate-800"
            >
              <SearchIcon className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Right Quick Links + CTA */}
          <div className="flex items-center gap-2 sm:gap-4">
            <nav className="hidden items-center gap-4 text-xs font-semibold text-slate-600 md:flex" aria-label="Primary">
              <button
                type="button"
                onClick={() => setTab('homes')}
                className={`cursor-pointer transition hover:text-slate-900 ${
                  tab === 'homes' ? 'text-slate-900 underline decoration-teal-600 decoration-2 underline-offset-4' : ''
                }`}
              >
                Explore
              </button>
              <button
                type="button"
                onClick={() => setTab('explorer')}
                className={`cursor-pointer transition hover:text-slate-900 ${
                  tab === 'explorer' ? 'text-slate-900 underline decoration-teal-600 decoration-2 underline-offset-4' : ''
                }`}
              >
                Market
              </button>
              <button
                type="button"
                onClick={() => setTab('insights')}
                className={`cursor-pointer transition hover:text-slate-900 ${
                  tab === 'insights' ? 'text-slate-900 underline decoration-teal-600 decoration-2 underline-offset-4' : ''
                }`}
              >
                Model OS
              </button>
            </nav>

            <button
              type="button"
              onClick={() => setTab('estimator')}
              className="cursor-pointer rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800"
            >
              Estimate Rent
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 pb-28 sm:px-6 sm:py-8 sm:pb-28">
        {tab === 'homes' && (
          <SmartHomesShowcase
            options={options}
            modelInfo={modelInfo}
            selectedCityFilter={selectedCityFilter}
            onSelectCityFilter={setSelectedCityFilter}
            onOpenInEstimator={handleOpenHomeInEstimator}
            onOpenTab={(nextTab) => {
              setTab(nextTab)
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          />
        )}

        {tab === 'estimator' && (
          <div className="space-y-6">
            {validPresets.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  Try sample:
                </span>
                {validPresets.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    disabled={loading}
                    onClick={() => applyPreset(preset)}
                    className="cursor-pointer rounded-full border border-slate-200 bg-white/90 px-3 py-1 text-xs font-medium text-slate-700 transition hover:border-teal-400 hover:bg-teal-50/50 hover:text-teal-800 disabled:opacity-60"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            )}

            <div className="grid items-start gap-6 lg:grid-cols-12">
              <div className="lg:col-span-6">
                {form ? (
                  <PredictionForm
                    options={options}
                    form={form}
                    loading={loading}
                    onChangeField={handleFieldChange}
                    onSubmit={handleSubmit}
                  />
                ) : (
                  <div className="surface-card p-6 text-sm text-slate-500">
                    {error ? 'Unable to load city and locality options.' : 'Loading property options…'}
                  </div>
                )}
              </div>

              <div className="lg:col-span-6">
                <PredictionResult
                  data={result}
                  whatIf={whatIf}
                  snapshot={snapshot}
                  error={error}
                  loading={loading}
                  onApplyScenario={handleApplyScenario}
                />
              </div>
            </div>

            <RecentEstimates
              items={history}
              onSelect={selectHistoryItem}
              onRemove={(id) => setHistory((prev) => prev.filter((item) => item.id !== id))}
              onClear={() => setHistory([])}
            />
          </div>
        )}

        {tab === 'explorer' && (
          <MarketExplorer
            citiesSummary={citiesSummary}
            summaryError={summaryError}
            onPickLocality={handlePickLocalityFromExplorer}
          />
        )}

        {tab === 'insights' && (
          <ModelInsights
            modelInfo={modelInfo}
            options={options}
            citiesSummary={citiesSummary}
            onPickLocality={handlePickLocalityFromExplorer}
            error={modelError}
          />
        )}
      </main>

      {/* Bottom Floating Dark Pill Dock (matching reference UI) */}
      <nav
        aria-label="Workspace Switcher"
        className="fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full border border-slate-700/60 bg-slate-900/95 p-1.5 text-white shadow-2xl backdrop-blur-md"
      >
        <button
          type="button"
          onClick={() => {
            setTab('homes')
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
          className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
            tab === 'homes' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-300 hover:text-white'
          }`}
        >
          <HomeIcon className="h-3.5 w-3.5" />
          <span>Smart Homes</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTab('estimator')
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
          className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
            tab === 'estimator' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-300 hover:text-white'
          }`}
        >
          <SparklesIcon className="h-3.5 w-3.5" />
          <span>Estimator</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTab('explorer')
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
          className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
            tab === 'explorer' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-300 hover:text-white'
          }`}
        >
          <CompassIcon className="h-3.5 w-3.5" />
          <span>Market</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTab('insights')
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
          className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
            tab === 'insights' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-300 hover:text-white'
          }`}
        >
          <ChartBarIcon className="h-3.5 w-3.5" />
          <span>Model</span>
        </button>
      </nav>
    </div>
  )
}
