import { useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent, ReactNode } from 'react'
import type { Reading, Rule } from '../api/types'
import { formatClock, formatShortDateTime, formatValue } from '../lib/format'

const HEIGHT = 190
const MARGIN = { top: 10, right: 10, bottom: 24, left: 40 }
const SERIES_COLOR = '#38bdf8'
const GRID_COLOR = '#334155'
const AXIS_TEXT_COLOR = '#64748b'
const SEVERITY_COLOR = { warning: '#f59e0b', critical: '#ef4444' } as const
const SEVERITY_LABEL = { warning: 'Atenção', critical: 'Crítico' } as const

interface ChartGeometry {
  plotWidth: number
  plotHeight: number
  tMin: number
  tMax: number
  xTicks: number[]
  yTicks: number[]
  x: (time: number) => number
  y: (value: number) => number
  line: string
  area: string | null
  useDayLabel: boolean
}

interface ReadingsChartProps {
  readings: Reading[]
  rules: Rule[]
  unit: string
}

// Arredonda o passo do eixo para 1, 2, 5 ou 10 vezes uma potência de 10.
function niceStep(raw: number): number {
  const exponent = Math.floor(Math.log10(raw))
  const base = 10 ** exponent
  const fraction = raw / base
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10
  return nice * base
}

function niceTicks(min: number, max: number, target: number) {
  const step = niceStep((max - min) / Math.max(1, target - 1))
  const start = Math.floor(min / step) * step
  const end = Math.ceil(max / step) * step
  const ticks: number[] = []

  for (let value = start; value <= end + step / 1000; value += step) {
    ticks.push(Number(value.toFixed(10)))
  }

  return { min: start, max: end, ticks }
}

export function ReadingsChart({ readings, rules, unit }: ReadingsChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)

  // O gráfico é desenhado na largura real do container, para o texto não distorcer.
  useEffect(() => {
    const element = containerRef.current
    if (!element) return

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (entry) setWidth(Math.round(entry.contentRect.width))
    })

    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  // A API devolve a leitura mais recente primeiro; o gráfico precisa da ordem do tempo.
  const points = useMemo(
    () =>
      readings
        .map((reading) => ({ t: new Date(reading.readAt).getTime(), value: reading.value }))
        .filter((point) => Number.isFinite(point.t) && Number.isFinite(point.value))
        .sort((a, b) => a.t - b.t),
    [readings],
  )

  const activeRules = useMemo(() => rules.filter((rule) => rule.active), [rules])

  const geometry = useMemo<ChartGeometry | null>(() => {
    if (points.length === 0 || width === 0) return null

    const plotWidth = Math.max(1, width - MARGIN.left - MARGIN.right)
    const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom

    // Os limites entram no domínio para aparecerem como linhas tracejadas.
    let minValue = Math.min(...points.map((p) => p.value), ...activeRules.map((r) => r.threshold))
    let maxValue = Math.max(...points.map((p) => p.value), ...activeRules.map((r) => r.threshold))

    if (minValue === maxValue) {
      minValue -= 1
      maxValue += 1
    }

    const yAxis = niceTicks(minValue, maxValue, 4)

    let tMin = points[0].t
    let tMax = points[points.length - 1].t

    if (tMin === tMax) {
      tMin -= 60_000
      tMax += 60_000
    }

    const x = (time: number) => MARGIN.left + ((time - tMin) / (tMax - tMin)) * plotWidth
    const y = (value: number) =>
      MARGIN.top + (1 - (value - yAxis.min) / (yAxis.max - yAxis.min)) * plotHeight

    const line = points
      .map(
        (point, index) =>
          `${index === 0 ? 'M' : 'L'}${x(point.t).toFixed(1)} ${y(point.value).toFixed(1)}`,
      )
      .join(' ')

    const baseline = (MARGIN.top + plotHeight).toFixed(1)
    const area =
      points.length > 1
        ? `${line} L${x(tMax).toFixed(1)} ${baseline} L${x(tMin).toFixed(1)} ${baseline} Z`
        : null

    const tickCount = plotWidth < 300 ? 3 : 4
    const xTicks = Array.from(
      { length: tickCount },
      (_, index) => tMin + ((tMax - tMin) * index) / (tickCount - 1),
    )

    return {
      plotWidth,
      plotHeight,
      tMin,
      tMax,
      xTicks,
      yTicks: yAxis.ticks,
      x,
      y,
      line,
      area,
      useDayLabel: tMax - tMin > 20 * 3_600_000,
    }
  }, [points, activeRules, width])

  function handlePointerMove(event: PointerEvent<SVGSVGElement>) {
    if (!geometry || points.length === 0) return

    const rect = event.currentTarget.getBoundingClientRect()
    if (rect.width === 0) return

    const pixelX = ((event.clientX - rect.left) / rect.width) * width
    const time =
      geometry.tMin + ((pixelX - MARGIN.left) / geometry.plotWidth) * (geometry.tMax - geometry.tMin)

    let nearest = 0
    for (let index = 1; index < points.length; index += 1) {
      if (Math.abs(points[index].t - time) < Math.abs(points[nearest].t - time)) {
        nearest = index
      }
    }

    setHoverIndex(nearest)
  }

  const hovered = hoverIndex !== null ? points[hoverIndex] : undefined

  let tooltip: ReactNode = null
  if (geometry && hovered) {
    const hx = geometry.x(hovered.t)
    const hy = geometry.y(hovered.value)
    const boxWidth = 120
    const boxHeight = 40
    const maxBoxX = Math.max(MARGIN.left, width - MARGIN.right - boxWidth)
    const boxX = Math.min(Math.max(hx - boxWidth / 2, MARGIN.left), maxBoxX)
    const boxY = hy - boxHeight - 10 < 0 ? hy + 10 : hy - boxHeight - 10

    tooltip = (
      <g pointerEvents="none">
        <line
          x1={hx}
          x2={hx}
          y1={MARGIN.top}
          y2={MARGIN.top + geometry.plotHeight}
          stroke="#475569"
          strokeDasharray="3 3"
        />
        <circle cx={hx} cy={hy} r={3.5} fill={SERIES_COLOR} stroke="#0f172a" strokeWidth={2} />
        <rect
          x={boxX}
          y={boxY}
          width={boxWidth}
          height={boxHeight}
          rx={6}
          fill="#0f172a"
          stroke={GRID_COLOR}
        />
        <text x={boxX + 8} y={boxY + 16} fill="#e2e8f0" fontSize={11} fontWeight={600}>
          {formatValue(hovered.value)} {unit}
        </text>
        <text x={boxX + 8} y={boxY + 31} fill="#94a3b8" fontSize={10}>
          {formatShortDateTime(new Date(hovered.t))}
        </text>
      </g>
    )
  }

  return (
    <div>
      <div ref={containerRef} className="w-full">
        {points.length === 0 ? (
          <div
            className="flex items-center justify-center rounded-lg border border-dashed border-slate-700 text-sm text-slate-500"
            style={{ height: HEIGHT }}
          >
            Sem leituras no período.
          </div>
        ) : geometry === null ? (
          <div style={{ height: HEIGHT }} />
        ) : (
          <svg
            width={width}
            height={HEIGHT}
            viewBox={`0 0 ${width} ${HEIGHT}`}
            role="img"
            aria-label={`Gráfico de linha com ${points.length} leituras de ${unit}`}
            className="block"
            onPointerMove={handlePointerMove}
            onPointerLeave={() => setHoverIndex(null)}
          >
            <title>Leituras de {unit}</title>

            {geometry.yTicks.map((tick) => (
              <g key={`y-${tick}`}>
                <line
                  x1={MARGIN.left}
                  x2={MARGIN.left + geometry.plotWidth}
                  y1={geometry.y(tick)}
                  y2={geometry.y(tick)}
                  stroke={GRID_COLOR}
                  strokeWidth={1}
                />
                <text
                  x={MARGIN.left - 6}
                  y={geometry.y(tick)}
                  fill={AXIS_TEXT_COLOR}
                  fontSize={10}
                  textAnchor="end"
                  dominantBaseline="middle"
                >
                  {formatValue(tick)}
                </text>
              </g>
            ))}

            {geometry.xTicks.map((tick, index) => (
              <text
                key={`x-${tick}`}
                x={geometry.x(tick)}
                y={HEIGHT - 6}
                fill={AXIS_TEXT_COLOR}
                fontSize={10}
                textAnchor={
                  index === 0
                    ? 'start'
                    : index === geometry.xTicks.length - 1
                      ? 'end'
                      : 'middle'
                }
              >
                {geometry.useDayLabel
                  ? formatShortDateTime(new Date(tick))
                  : formatClock(new Date(tick))}
              </text>
            ))}

            {activeRules.map((rule) => (
              <line
                key={`rule-${rule.id}`}
                x1={MARGIN.left}
                x2={MARGIN.left + geometry.plotWidth}
                y1={geometry.y(rule.threshold)}
                y2={geometry.y(rule.threshold)}
                stroke={SEVERITY_COLOR[rule.severity]}
                strokeWidth={1}
                strokeDasharray="4 4"
                opacity={0.8}
              />
            ))}

            {geometry.area && (
              <path d={geometry.area} fill={SERIES_COLOR} fillOpacity={0.12} />
            )}

            <path
              d={geometry.line}
              fill="none"
              stroke={SERIES_COLOR}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {points.length === 1 && (
              <circle
                cx={geometry.x(points[0].t)}
                cy={geometry.y(points[0].value)}
                r={3}
                fill={SERIES_COLOR}
              />
            )}

            {tooltip}
          </svg>
        )}
      </div>

      {activeRules.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
          {activeRules.map((rule) => (
            <li key={rule.id} className="flex items-center gap-1.5">
              <span
                className="h-0.5 w-4 rounded"
                style={{ backgroundColor: SEVERITY_COLOR[rule.severity] }}
              />
              {SEVERITY_LABEL[rule.severity]} {formatValue(rule.threshold)} {unit}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}