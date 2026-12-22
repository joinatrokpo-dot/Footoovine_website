'use client'

import { TrendingDown, TrendingUp } from 'lucide-react'
import { useId, useState } from 'react'

import { formatFcfa } from '@/lib/prototype-data'
import type { MonthPoint } from '@/lib/rules/monthlySeries'

export type OwnerTrends = {
  logins: MonthPoint[]
  signups: MonthPoint[]
  newSellers: MonthPoint[]
  publishedArticles: MonthPoint[]
  salesCount: MonthPoint[]
  salesFcfa: MonthPoint[]
  commissionsFcfa: MonthPoint[]
}

type SeriesKey = keyof OwnerTrends

interface SeriesConfig {
  key: SeriesKey
  label: string
  chartKind: 'area' | 'bars'
  accent: 'plum' | 'rose'
  isMoney?: boolean
  note?: string
}

const SERIES_CONFIGS: SeriesConfig[] = [
  { key: 'salesFcfa', label: 'Ventes (montant)', chartKind: 'area', accent: 'plum', isMoney: true },
  {
    key: 'commissionsFcfa',
    label: 'Commissions',
    chartKind: 'area',
    accent: 'rose',
    isMoney: true,
  },
  { key: 'salesCount', label: 'Nombre de ventes', chartKind: 'bars', accent: 'plum' },
  { key: 'publishedArticles', label: 'Articles publiés', chartKind: 'bars', accent: 'rose' },
  { key: 'newSellers', label: 'Nouveaux/nouvelles vendeur(se)s', chartKind: 'bars', accent: 'plum' },
  { key: 'signups', label: 'Inscriptions', chartKind: 'bars', accent: 'rose' },
  {
    key: 'logins',
    label: 'Connexions',
    chartKind: 'bars',
    accent: 'plum',
    note: 'Comptées depuis le 10 décembre 2026',
  },
]

const MONTH_FORMATTER = new Intl.DateTimeFormat('fr-FR', {
  month: 'short',
  year: '2-digit',
  timeZone: 'UTC',
})

function formatShortMonth(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number)
  if (!y || !m) return monthKey
  return MONTH_FORMATTER.format(new Date(Date.UTC(y, m - 1, 15)))
}

function formatMetricValue(value: number, isMoney?: boolean): string {
  return isMoney ? formatFcfa(value) : value.toLocaleString('fr-FR')
}

function computeDelta(points: MonthPoint[]): {
  current: number
  label: string
  tone: 'up' | 'down' | 'flat'
} {
  const current = points.at(-1)?.value ?? 0
  const previous = points.at(-2)?.value ?? 0
  if (previous === 0) {
    if (current > 0) return { current, label: '▲ Nouveau', tone: 'up' }
    return { current, label: '0 %', tone: 'flat' }
  }
  const pct = Math.round(((current - previous) / previous) * 100)
  if (pct > 0) return { current, label: `▲ +${pct} %`, tone: 'up' }
  if (pct < 0) return { current, label: `▼ −${Math.abs(pct)} %`, tone: 'down' }
  return { current, label: '0 %', tone: 'flat' }
}

function DeltaPill({
  label,
  tone,
  darkSurface = false,
}: {
  label: string
  tone: 'up' | 'down' | 'flat'
  darkSurface?: boolean
}) {
  const classes = darkSurface
    ? tone === 'up'
      ? 'bg-[#ECFDF3]/15 text-[#A7F3D0]'
      : tone === 'down'
        ? 'bg-[#FEF2F2]/15 text-[#FECACA]'
        : 'bg-white/10 text-[#DCD6E3]'
    : tone === 'up'
      ? 'bg-[#ECFDF3] text-[#15803D]'
      : tone === 'down'
        ? 'bg-[#FEF2F2] text-[#B91C1C]'
        : 'bg-[#EEEAF4] text-[#4B4163]'

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${classes}`}
    >
      {label}
    </span>
  )
}

function MiniSparkline({ points, stroke }: { points: MonthPoint[]; stroke: string }) {
  const width = 92
  const height = 28
  const pad = 3
  const max = Math.max(1, ...points.map((p) => p.value))
  const coords = points.map((p, i) => ({
    x: pad + (i / Math.max(1, points.length - 1)) * (width - pad * 2),
    y: pad + (1 - p.value / max) * (height - pad * 2),
  }))
  const path = buildSmoothPath(coords)

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${width} ${height}`}
      className="h-7 w-[92px] overflow-visible"
    >
      <path d={path} fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function buildSmoothPath(coords: { x: number; y: number }[]): string {
  if (coords.length === 0) return ''
  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`
  for (let i = 1; i < coords.length; i++) {
    const prev = coords[i - 1]
    const curr = coords[i]
    const cx = ((prev.x + curr.x) / 2).toFixed(1)
    d += ` C ${cx} ${prev.y.toFixed(1)}, ${cx} ${curr.y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`
  }
  return d
}

function SeriesChartCard({ config, points }: { config: SeriesConfig; points: MonthPoint[] }) {
  const gradId = useId()
  const [selectedIndex, setSelectedIndex] = useState<number>(Math.max(0, points.length - 1))
  const delta = computeDelta(points)
  const activePoint = points[selectedIndex] ?? points.at(-1)
  const max = Math.max(1, ...points.map((p) => p.value))

  const strokeColor = config.accent === 'rose' ? '#C2647F' : '#4B4163'
  const fillColor = config.accent === 'rose' ? '#D98FA6' : '#4B4163'

  const summaryAria = `${config.label} sur 12 mois : ${formatMetricValue(delta.current, config.isMoney)} ce mois-ci (${delta.label} par rapport au mois précédent).`

  const width = 320
  const height = 112
  const padX = 10
  const padTop = 14
  const padBottom = 10
  const baselineY = height - padBottom

  const coords = points.map((p, i) => ({
    x: padX + (i / Math.max(1, points.length - 1)) * (width - padX * 2),
    y: padTop + (1 - p.value / max) * (baselineY - padTop),
    point: p,
  }))
  const linePath = buildSmoothPath(coords)
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords.at(-1)!.x.toFixed(1)} ${baselineY} L ${coords[0].x.toFixed(1)} ${baselineY} Z`
      : ''

  // Show 5 evenly spaced short month labels (first, quarters, last) so labels never collide on 390px screens.
  const tickIndices = new Set([0, 3, 6, 9, Math.max(0, points.length - 1)])

  return (
    <article className="rounded-[24px] border border-[#DCD6E3] bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-[#6B6573]">{config.label}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <p className="text-xl font-extrabold text-[#1E1A24] tabular-nums">
              {formatMetricValue(delta.current, config.isMoney)}
            </p>
            <DeltaPill label={delta.label} tone={delta.tone} />
          </div>
          <p className="mt-0.5 text-[11px] text-[#6B6573]">Ce mois-ci</p>
        </div>

        {activePoint && (
          <div className="rounded-2xl bg-[#F4F1F6] px-3 py-1.5 text-right">
            <p className="text-[11px] font-medium text-[#6B6573]">
              {formatShortMonth(activePoint.month)}
            </p>
            <p className="text-xs font-bold text-[#1E1A24] tabular-nums">
              {formatMetricValue(activePoint.value, config.isMoney)}
            </p>
          </div>
        )}
      </div>

      <div role="img" aria-label={summaryAria} className="mt-4">
        {config.chartKind === 'area' ? (
          <svg viewBox={`0 0 ${width} ${height}`} className="h-32 w-full overflow-visible">
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={fillColor} stopOpacity="0.28" />
                <stop offset="100%" stopColor={fillColor} stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Repères horizontaux discrets */}
            {[0.25, 0.6, 1].map((ratio) => {
              const y = padTop + (1 - ratio) * (baselineY - padTop)
              return (
                <line
                  key={ratio}
                  x1={padX}
                  x2={width - padX}
                  y1={y}
                  y2={y}
                  stroke="#EEEAF4"
                  strokeDasharray="3 3"
                />
              )
            })}

            {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke={strokeColor}
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            )}

            {coords.map((c, idx) => {
              const active = idx === selectedIndex
              return (
                <g key={c.point.month}>
                  {active && (
                    <line
                      x1={c.x}
                      x2={c.x}
                      y1={padTop}
                      y2={baselineY}
                      stroke="#DCD6E3"
                      strokeWidth="1.5"
                    />
                  )}
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={active ? 4.5 : 2.5}
                    fill={active ? '#FFFFFF' : strokeColor}
                    stroke={strokeColor}
                    strokeWidth={active ? 2.5 : 0}
                  />
                  <rect
                    x={c.x - 12}
                    y={0}
                    width={24}
                    height={height}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={() => setSelectedIndex(idx)}
                  />
                </g>
              )
            })}
          </svg>
        ) : (
          <div className="flex h-32 items-end gap-1.5 pt-3">
            {points.map((p, idx) => {
              const pct = p.value === 0 ? 0 : Math.max(8, Math.round((p.value / max) * 100))
              const active = idx === selectedIndex
              const barColor = active
                ? config.accent === 'rose'
                  ? 'bg-[#C2647F]'
                  : 'bg-[#4B4163]'
                : config.accent === 'rose'
                  ? 'bg-[#F2C4D2]'
                  : 'bg-[#DCD6E3]'

              return (
                <button
                  key={p.month}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onFocus={() => setSelectedIndex(idx)}
                  onClick={() => setSelectedIndex(idx)}
                  aria-label={`${formatShortMonth(p.month)} : ${formatMetricValue(p.value, config.isMoney)}`}
                  className="group flex h-full flex-1 cursor-pointer flex-col items-center justify-end rounded-lg"
                >
                  <span
                    className={`w-full rounded-full transition-all ${
                      p.value === 0 ? 'h-1.5 bg-[#EEEAF4]' : barColor
                    }`}
                    style={p.value === 0 ? undefined : { height: `${pct}%` }}
                  />
                </button>
              )
            })}
          </div>
        )}

        <div className="mt-2 flex items-center justify-between text-[11px] text-[#6B6573]">
          {points.map((p, idx) =>
            tickIndices.has(idx) ? (
              <span key={p.month} className="tabular-nums">
                {formatShortMonth(p.month)}
              </span>
            ) : null,
          )}
        </div>
      </div>

      {/* Tableau accessible pour les lecteurs d'écran */}
      <table className="sr-only">
        <caption>{config.label} sur les 12 derniers mois</caption>
        <thead>
          <tr>
            <th>Mois</th>
            <th>Valeur</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.month}>
              <td>{formatShortMonth(p.month)}</td>
              <td>{formatMetricValue(p.value, config.isMoney)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {config.note && <p className="mt-2 text-[11px] text-[#6B6573]">{config.note}</p>}
    </article>
  )
}

export function OwnerTrendsSection({ trends }: { trends: OwnerTrends }) {
  const salesDelta = computeDelta(trends.salesFcfa)
  const commDelta = computeDelta(trends.commissionsFcfa)

  const compactTiles: { config: SeriesConfig; points: MonthPoint[] }[] = [
    { config: SERIES_CONFIGS[2], points: trends.salesCount },
    { config: SERIES_CONFIGS[3], points: trends.publishedArticles },
    { config: SERIES_CONFIGS[4], points: trends.newSellers },
    { config: SERIES_CONFIGS[5], points: trends.signups },
    { config: SERIES_CONFIGS[6], points: trends.logins },
  ]

  return (
    <section aria-labelledby="owner-trends-title" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="ftv-legende text-[#4B4163]">Admin principale</p>
          <h2 id="owner-trends-title" className="ftv-titre-2 text-[#1E1A24]">
            Tendances sur 12 mois
          </h2>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#EEEAF4] px-3 py-1 text-xs font-bold text-[#4B4163]">
          {salesDelta.tone === 'down' ? (
            <TrendingDown aria-hidden="true" className="h-3.5 w-3.5 text-[#B91C1C]" />
          ) : (
            <TrendingUp aria-hidden="true" className="h-3.5 w-3.5 text-[#4B4163]" />
          )}
          <span>Ce mois-ci vs mois précédent</span>
        </span>
      </div>

      {/* Carte vedette Nuit (Ventes + Commissions du mois) */}
      <div className="relative overflow-hidden rounded-[24px] bg-[#1E1A24] p-5 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-14 -right-14 h-40 w-40 rounded-full bg-[#4B4163]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-7 right-7 h-10 w-10 rounded-full bg-[#D98FA6]"
        />
        <div className="relative grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium text-[#DCD6E3]">Ventes ce mois-ci</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <p className="text-2xl font-extrabold tabular-nums">
                {formatFcfa(salesDelta.current)}
              </p>
              <DeltaPill label={salesDelta.label} tone={salesDelta.tone} darkSurface />
            </div>
            <div className="mt-2">
              <MiniSparkline points={trends.salesFcfa} stroke="#D98FA6" />
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#DCD6E3]">Commissions ce mois-ci</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <p className="text-2xl font-extrabold tabular-nums">
                {formatFcfa(commDelta.current)}
              </p>
              <DeltaPill label={commDelta.label} tone={commDelta.tone} darkSurface />
            </div>
            <div className="mt-2">
              <MiniSparkline points={trends.commissionsFcfa} stroke="#EEEAF4" />
            </div>
          </div>
        </div>
      </div>

      {/* Tuiles « ce mois-ci » avec sparklines */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {compactTiles.map(({ config, points }, idx) => {
          const d = computeDelta(points)
          return (
            <div
              key={config.key}
              className={`rounded-[24px] border border-[#DCD6E3] bg-white p-4 ${
                idx === compactTiles.length - 1 ? 'col-span-2 lg:col-span-1' : ''
              }`}
            >
              <p className="text-xs font-semibold text-[#6B6573]">{config.label}</p>
              <p className="mt-1.5 text-2xl font-extrabold text-[#1E1A24] tabular-nums">
                {formatMetricValue(d.current)}
              </p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <DeltaPill label={d.label} tone={d.tone} />
                <MiniSparkline
                  points={points}
                  stroke={config.accent === 'rose' ? '#C2647F' : '#4B4163'}
                />
              </div>
            </div>
          )
        })}
      </div>

      {/* 7 graphiques détaillés sur 12 mois */}
      <div className="grid gap-4 lg:grid-cols-2">
        {SERIES_CONFIGS.map((cfg) => (
          <SeriesChartCard key={cfg.key} config={cfg} points={trends[cfg.key]} />
        ))}
      </div>
    </section>
  )
}
