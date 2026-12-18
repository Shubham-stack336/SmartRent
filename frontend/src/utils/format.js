const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')

const OFFLINE_MESSAGE = API_BASE
  ? `Cannot reach the SmartRent API at ${API_BASE}. Note: Render free instances can take ~30–50s to wake up.`
  : 'Cannot reach the SmartRent API server. Make sure FastAPI is running.'

export function formatINR(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—'
  return '₹' + Math.round(value).toLocaleString('en-IN')
}

export function formatAnnualLakhs(monthlyRent) {
  if (typeof monthlyRent !== 'number' || Number.isNaN(monthlyRent)) return '—'
  const annual = monthlyRent * 12
  if (annual >= 100000) {
    return `₹${(annual / 100000).toFixed(2)} L / yr`
  }
  return `${formatINR(annual)} / yr`
}

export function formatPercentDiff(rent, baseline) {
  if (!baseline || baseline <= 0) return { diff: 0, label: 'No baseline', tone: 'neutral' }
  const diff = Math.round((rent / baseline - 1) * 100)
  if (diff === 0) return { diff: 0, label: 'At median', tone: 'neutral' }
  return {
    diff,
    label: `${Math.abs(diff)}% ${diff > 0 ? 'above' : 'below'}`,
    tone: diff > 0 ? 'above' : 'below',
  }
}

export function formatModelName(key) {
  const names = {
    gradient_boosting: 'Gradient Boosting',
    random_forest: 'Random Forest',
    neural_network_4layer: '4-Layer Neural Network',
    median_baseline: 'Median Baseline',
  }
  if (names[key]) return names[key]
  return String(key || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

export async function apiRequest(url, options) {
  const targetUrl = API_BASE && url.startsWith('/') ? `${API_BASE}${url}` : url
  let res
  try {
    res = await fetch(targetUrl, options)
  } catch {
    throw new Error(OFFLINE_MESSAGE)
  }

  const body = await res.json().catch(() => null)
  if (res.ok && body) return body

  const detail = body?.detail
  if (Array.isArray(detail)) {
    throw new Error(detail.map((d) => `${d.loc?.at(-1) ?? 'input'}: ${d.msg}`).join(', '))
  }
  throw new Error(detail ?? OFFLINE_MESSAGE)
}
