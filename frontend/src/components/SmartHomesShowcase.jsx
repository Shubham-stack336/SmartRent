import { useEffect, useMemo, useState } from 'react'
import { apiRequest, formatINR } from '../utils/format.js'
import { HomeArtwork } from './HomeArtwork.jsx'
import {
  ArrowRightIcon,
  DocumentIcon,
  HeartIcon,
  LockIcon,
  ShieldCheckIcon,
  SparklesIcon,
  WalletIcon,
} from './Icons.jsx'

const FEATURED_RESIDENCE = {
  id: 'featured-glasshouse',
  badge: 'Smart Lock & AI',
  eyebrow: 'FEATURED RESIDENCE',
  title: 'The Glasshouse Loft, Andheri West',
  city: 'Mumbai',
  locality: 'Andheri West',
  property_type: 'Flat',
  area: 1350,
  beds: 3,
  bathrooms: 3,
  balconies: 2,
  artwork: 'glasshouse',
  tag: 'Move-in Ready',
}

const CURATED_HOMES = [
  {
    id: 'mumbai-andheri',
    badge: 'Smart Ready',
    title: 'Sunlit 2 BHK Studio',
    city: 'Mumbai',
    locality: 'Andheri West',
    property_type: 'Flat',
    area: 950,
    beds: 2,
    bathrooms: 2,
    balconies: 1,
    artwork: 'sunlit',
    feature: 'Smart Lock',
  },
  {
    id: 'bangalore-whitefield',
    badge: 'Verified AI',
    title: 'Skyline Glass Loft',
    city: 'Bangalore',
    locality: 'Whitefield',
    property_type: 'Flat',
    area: 1450,
    beds: 3,
    bathrooms: 3,
    balconies: 2,
    artwork: 'loft',
    feature: 'EV Parking',
  },
  {
    id: 'pune-kharadi',
    badge: 'Zero Deposit',
    title: 'Minimal 2 BHK Haven',
    city: 'Pune',
    locality: 'Kharadi',
    property_type: 'Flat',
    area: 1050,
    beds: 2,
    bathrooms: 2,
    balconies: 1,
    artwork: 'minimal',
    feature: 'Green Balcony',
  },
  {
    id: 'delhi-saket',
    badge: 'Smart Ready',
    title: 'Parkview 2 BHK Residence',
    city: 'New Delhi',
    locality: 'Saket',
    property_type: 'Flat',
    area: 1100,
    beds: 2,
    bathrooms: 2,
    balconies: 1,
    artwork: 'parkview',
    feature: 'Park Facing',
  },
  {
    id: 'hyderabad-kondapur',
    badge: 'Verified AI',
    title: 'Tech Corridor Suite',
    city: 'Hyderabad',
    locality: 'Kondapur',
    property_type: 'Flat',
    area: 1200,
    beds: 2,
    bathrooms: 2,
    balconies: 1,
    artwork: 'terrace',
    feature: 'Fiber Ready',
  },
  {
    id: 'chennai-velachery',
    badge: 'Move-in Ready',
    title: 'Breezy Coastal Flat',
    city: 'Chennai',
    locality: 'Velachery',
    property_type: 'Flat',
    area: 1000,
    beds: 2,
    bathrooms: 2,
    balconies: 1,
    artwork: 'coastal',
    feature: 'Panoramic View',
  },
  {
    id: 'kolkata-newtown',
    badge: 'Zero Deposit',
    title: 'Lakeside Modern 2 BHK',
    city: 'Kolkata',
    locality: 'New Town',
    property_type: 'Flat',
    area: 980,
    beds: 2,
    bathrooms: 2,
    balconies: 1,
    artwork: 'lakeside',
    feature: 'Lake View',
  },
  {
    id: 'ahmedabad-bopal',
    badge: 'Smart Ready',
    title: 'Courtyard Family Home',
    city: 'Ahmedabad',
    locality: 'Bopal',
    property_type: 'Flat',
    area: 1250,
    beds: 3,
    bathrooms: 2,
    balconies: 2,
    artwork: 'courtyard',
    feature: 'Gated Calm',
  },
  {
    id: 'nagpur-mihan',
    badge: 'Verified AI',
    title: 'Serene Horizon 2 BHK',
    city: 'Nagpur',
    locality: 'Mihan',
    property_type: 'Flat',
    area: 950,
    beds: 2,
    bathrooms: 2,
    balconies: 2,
    artwork: 'horizon',
    feature: 'Quiet Zone',
  },
]

const SAVED_KEY = 'smartrent_saved_homes_v1'

function loadSavedIds() {
  try {
    const raw = localStorage.getItem(SAVED_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export default function SmartHomesShowcase({
  options,
  modelInfo,
  selectedCityFilter,
  onSelectCityFilter,
  onOpenInEstimator,
  onOpenTab,
}) {
  const [furnishedMode, setFurnishedMode] = useState(true)
  const [showAllCities, setShowAllCities] = useState(false)
  const [savedIds, setSavedIds] = useState(loadSavedIds)
  const [estimateState, setEstimateState] = useState({ key: '', map: {} })

  const activeFurnishing = furnishedMode ? 'Furnished' : 'Semi-Furnished'

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(savedIds))
    } catch {
      // ignore storage errors
    }
  }, [savedIds])

  const verifiedListings = useMemo(() => {
    if (!options) return CURATED_HOMES
    return CURATED_HOMES.filter(
      (home) =>
        options.cities.includes(home.city) &&
        options.localities[home.city]?.includes(home.locality),
    )
  }, [options])

  const featuredHome = useMemo(() => {
    if (selectedCityFilter) {
      const match = verifiedListings.find((h) => h.city === selectedCityFilter)
      if (match) {
        return {
          ...match,
          eyebrow: 'FEATURED RESIDENCE',
          title: `${match.title}, ${match.locality}`,
          tag: 'Move-in Ready',
        }
      }
    }
    if (
      options &&
      (!options.cities.includes(FEATURED_RESIDENCE.city) ||
        !options.localities[FEATURED_RESIDENCE.city]?.includes(FEATURED_RESIDENCE.locality))
    ) {
      const fallback = verifiedListings[0]
      if (fallback) {
        return {
          ...fallback,
          eyebrow: 'FEATURED RESIDENCE',
          title: `${fallback.title}, ${fallback.locality}`,
          tag: 'Move-in Ready',
        }
      }
    }
    return FEATURED_RESIDENCE
  }, [options, selectedCityFilter, verifiedListings])

  const visibleListings = useMemo(() => {
    if (selectedCityFilter) {
      return verifiedListings.filter((home) => home.city === selectedCityFilter)
    }
    return showAllCities ? verifiedListings : verifiedListings.slice(0, 3)
  }, [verifiedListings, selectedCityFilter, showAllCities])

  const estimateKey = `${activeFurnishing}|${featuredHome.id}|${verifiedListings.length}`

  useEffect(() => {
    if (!options || verifiedListings.length === 0) return

    let cancelled = false
    const allItems = [featuredHome, ...verifiedListings]
    const payload = {
      items: allItems.map((home) => ({
        city: home.city,
        locality: home.locality,
        area: home.area,
        beds: home.beds,
        bathrooms: home.bathrooms,
        balconies: home.balconies,
        furnishing: activeFurnishing,
        property_type: home.property_type,
      })),
    }

    apiRequest('/api/predict/batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
      .then((res) => {
        if (cancelled) return
        const nextMap = {}
        allItems.forEach((home, idx) => {
          if (res.predictions?.[idx]) {
            nextMap[home.id] = res.predictions[idx]
          }
        })
        setEstimateState({ key: estimateKey, map: nextMap })
      })
      .catch(() => {
        if (!cancelled) {
          setEstimateState((prev) => ({ key: estimateKey, map: prev.map }))
        }
      })

    return () => {
      cancelled = true
    }
  }, [options, activeFurnishing, featuredHome, verifiedListings, estimateKey])

  const estimatesById = estimateState.map
  const loadingEstimates = Boolean(options && verifiedListings.length > 0 && estimateState.key !== estimateKey)

  function toggleSaved(id) {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  function handleInspectHome(home) {
    onOpenInEstimator({
      city: home.city,
      locality: home.locality,
      property_type: home.property_type,
      furnishing: activeFurnishing,
      area: String(home.area),
      beds: String(home.beds),
      bathrooms: String(home.bathrooms),
      balconies: String(home.balconies),
    })
  }

  const featuredEstimate = estimatesById[featuredHome.id]
  const totalCities = options?.cities?.length ?? 9

  return (
    <div className="space-y-16 pb-20">
      {/* HERO SECTION */}
      <section className="grid items-center gap-10 pt-2 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-indigo-500" />
            Zero Brokerage · {totalCities} Indian Metro Cities
          </span>

          <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.5rem] lg:leading-[1.05]">
            Renting,
            <br />
            made effortless.
          </h1>

          <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-600">
            Discover verified apartments across {totalCities} Indian cities with AI-calibrated rent
            estimates, 80% market bands, and instant locality benchmarks—all in one calm,
            translucent interface.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a
              href="#curated-homes"
              className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              <span>Browse Smart Homes</span>
              <ArrowRightIcon className="h-4 w-4" />
            </a>
            <button
              type="button"
              onClick={() => onOpenTab('estimator')}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-5 py-3 text-sm font-semibold text-slate-800 shadow-2xs backdrop-blur-md transition hover:border-slate-300 hover:bg-white"
            >
              <span>Open Rent Estimator</span>
            </button>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheckIcon className="h-4 w-4 text-teal-700" />
              100% Verified
            </span>
            <span className="inline-flex items-center gap-1.5">
              <SparklesIcon className="h-4 w-4 text-teal-700" />
              {modelInfo ? `R² ${modelInfo.r2.toFixed(2)} AI Model` : 'Instant Benchmarks'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <LockIcon className="h-4 w-4 text-teal-700" />
              80% Market Range
            </span>
          </div>
        </div>

        {/* FEATURED SHOWCASE CARD */}
        <div className="lg:col-span-6">
          <div className="glass-card p-3 sm:p-3.5">
            <div className="relative h-64 overflow-hidden rounded-2xl sm:h-72">
              <HomeArtwork variant={featuredHome.artwork ?? 'glasshouse'} className="h-full w-full" />

              {/* Top pills */}
              <div className="absolute top-3 right-3 left-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/92 px-3 py-1 text-[11px] font-semibold text-slate-800 shadow-xs backdrop-blur-md">
                  <SparklesIcon className="h-3.5 w-3.5 text-teal-700" />
                  {featuredHome.badge}
                </span>

                <button
                  type="button"
                  aria-label="Save featured home"
                  onClick={() => toggleSaved(featuredHome.id)}
                  className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/92 shadow-xs backdrop-blur-md transition hover:scale-105 ${
                    savedIds.includes(featuredHome.id) ? 'text-rose-500' : 'text-slate-600'
                  }`}
                >
                  <HeartIcon filled={savedIds.includes(featuredHome.id)} className="h-4 w-4" />
                </button>
              </div>

              {/* Bottom frosted overlay */}
              <div className="absolute right-3 bottom-3 left-3 flex flex-wrap items-end justify-between gap-2 rounded-2xl bg-slate-900/75 px-4 py-3 text-white backdrop-blur-md">
                <div>
                  <p className="text-[10px] font-semibold tracking-wider text-slate-300 uppercase">
                    {featuredHome.eyebrow}
                  </p>
                  <p className="text-sm font-bold sm:text-base">{featuredHome.title}</p>
                </div>
                <div className="text-right">
                  <p className="font-display text-lg font-extrabold tabular-nums sm:text-xl">
                    {featuredEstimate
                      ? `${formatINR(featuredEstimate.rent)}`
                      : loadingEstimates
                        ? 'Estimating…'
                        : '₹52,000'}
                    <span className="text-xs font-normal text-slate-300">/mo</span>
                  </p>
                  {featuredEstimate && (
                    <p className="text-[10px] text-teal-200 tabular-nums">
                      Range {formatINR(featuredEstimate.low)}–{formatINR(featuredEstimate.high)}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-2 pb-1 text-xs">
              <div className="flex items-center gap-4 text-slate-600">
                <span>
                  {featuredHome.beds} BHK · {featuredHome.area.toLocaleString('en-IN')} sq ft
                </span>
                <span className="hidden sm:inline">• {featuredHome.tag}</span>
              </div>
              <button
                type="button"
                onClick={() => handleInspectHome(featuredHome)}
                className="inline-flex cursor-pointer items-center gap-1 font-semibold text-indigo-600 transition hover:text-indigo-800"
              >
                <span>Open Estimator</span>
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: SMART RENT OS */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold tracking-widest text-indigo-600 uppercase">
              SMART RENT OS
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Everything automated. Zero friction.
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Try the interactive furnishing toggle below
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {/* Card 1 */}
          <div className="glass-card flex flex-col justify-between p-5">
            <div>
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <DocumentIcon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">AI Rent Calibration</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Trained on 118,000+ cleaned Indian listings across {totalCities} cities using
                target-encoded localities and Gradient Boosting.
              </p>
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-slate-200/70 pt-3 text-xs">
              <span className="font-semibold text-indigo-600">
                {modelInfo
                  ? `Status: R² ${modelInfo.r2.toFixed(3)} Verified`
                  : 'Status: Model Verified'}
              </span>
              <button
                type="button"
                onClick={() => onOpenTab('insights')}
                className="cursor-pointer font-semibold text-slate-600 hover:text-indigo-700"
              >
                Metrics →
              </button>
            </div>
          </div>

          {/* Card 2 */}
          <div className="glass-card flex flex-col justify-between p-5">
            <div>
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                <WalletIcon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">Live Market Benchmarks</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Instant 80% price range bands alongside city medians, locality medians, and ₹/sq ft
                value indicators.
              </p>
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-slate-200/70 pt-3 text-xs">
              <span className="text-slate-500">Coverage: 7,000+ areas</span>
              <button
                type="button"
                onClick={() => onOpenTab('explorer')}
                className="cursor-pointer rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100"
              >
                Explore Market
              </button>
            </div>
          </div>

          {/* Card 3: Interactive Toggle */}
          <div className="glass-card flex flex-col justify-between p-5">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <LockIcon className="h-5 w-5" />
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={furnishedMode}
                  aria-label="Toggle Furnished Smart Living Mode"
                  onClick={() => setFurnishedMode((prev) => !prev)}
                  className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                    furnishedMode ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                      furnishedMode ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <h3 className="mt-4 text-base font-bold text-slate-900">Smart Furnishing Mode</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Flip the switch to compare live ML rent estimates for fully{' '}
                <strong>Furnished</strong> vs <strong>Semi-Furnished</strong> homes below.
              </p>
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-slate-200/70 pt-3 text-xs">
              <span className="font-semibold text-emerald-700">
                Active: {activeFurnishing}
              </span>
              <span className="font-mono text-[11px] text-slate-400">BATCH ML</span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: CURATED HOMES */}
      <section id="curated-homes" className="space-y-5 scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold tracking-widest text-indigo-600 uppercase">
              CURATED HOMES
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Move-in ready apartments
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-500 tabular-nums">
              {visibleListings.length} of {verifiedListings.length} Verified Listings
            </span>
            {!selectedCityFilter && verifiedListings.length > 3 && (
              <button
                type="button"
                onClick={() => setShowAllCities((prev) => !prev)}
                className="cursor-pointer rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50"
              >
                {showAllCities ? 'Show Top 3' : `View All ${totalCities} Cities`}
              </button>
            )}
          </div>
        </div>

        {/* City filter chips */}
        {options && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onSelectCityFilter('')
                setShowAllCities(false)
              }}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedCityFilter === ''
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'border border-slate-200 bg-white/85 text-slate-700 hover:bg-white'
              }`}
            >
              Featured
            </button>
            {options.cities.map((c) => {
              const active = selectedCityFilter === c
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => onSelectCityFilter(active ? '' : c)}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'border border-slate-200 bg-white/85 text-slate-700 hover:bg-white'
                  }`}
                >
                  {c}
                </button>
              )
            })}
          </div>
        )}

        {/* 3-Column Card Grid */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleListings.map((home) => {
            const est = estimatesById[home.id]
            const saved = savedIds.includes(home.id)

            return (
              <article
                key={home.id}
                className="glass-card group flex flex-col justify-between p-3 transition hover:-translate-y-0.5 hover:shadow-[0_18px_45px_-16px_rgba(15,23,42,0.16)]"
              >
                <div>
                  <div className="relative h-44 overflow-hidden rounded-2xl">
                    <HomeArtwork
                      variant={home.artwork}
                      className="h-full w-full transition duration-500 group-hover:scale-103"
                    />
                    <div className="absolute top-2.5 right-2.5 left-2.5 flex items-center justify-between">
                      <span className="rounded-full bg-white/92 px-2.5 py-1 text-[11px] font-semibold text-slate-800 shadow-2xs backdrop-blur-md">
                        {home.badge}
                      </span>
                      <button
                        type="button"
                        aria-label={`Save ${home.title}`}
                        onClick={() => toggleSaved(home.id)}
                        className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/92 shadow-2xs backdrop-blur-md transition hover:scale-105 ${
                          saved ? 'text-rose-500' : 'text-slate-600'
                        }`}
                      >
                        <HeartIcon filled={saved} className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3.5 px-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900">{home.title}</h3>
                      <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 tabular-nums">
                        {est
                          ? `${formatINR(est.rent)}/mo`
                          : loadingEstimates
                            ? '…'
                            : 'Estimate'}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-slate-500">
                      {home.locality}, {home.city} · {activeFurnishing} · {home.area} sq ft ·{' '}
                      {home.feature}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleInspectHome(home)}
                  className="mt-4 w-full cursor-pointer rounded-full bg-slate-900 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  Open in Estimator
                </button>
              </article>
            )
          })}
        </div>
      </section>
    </div>
  )
}
