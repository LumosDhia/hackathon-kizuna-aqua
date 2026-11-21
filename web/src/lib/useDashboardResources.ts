import { useCallback, useState } from 'react'
import { api, type Forecast, type OverviewPlot } from '../api'
import { useDashboardPoll } from './useDashboardPoll'

type WaterData = Awaited<ReturnType<typeof api.waterSources>>
type Resource<T> = { data: T | null; failed: boolean }
const pending = { data: null, failed: false }
export function useDashboardResources(farmId: number, plots: OverviewPlot[], revision: number) {
  const [forecast, setForecast] = useState<Resource<Forecast>>(pending)
  const [water, setWater] = useState<Resource<WaterData>>(pending)
  const [history, setHistory] = useState<Resource<(number | null)[]> & { plotKey: string } | null>(null)
  const plotKey = plots.filter((plot) => plot.last_ts != null).map((plot) => plot.id).sort((a, b) => a - b).join(',')
  const loadContext = useCallback(async (signal: AbortSignal) => {
    await Promise.all([
      api.forecast(farmId, signal).then(
        (data) => { if (!signal.aborted) setForecast({ data, failed: false }) },
        () => { if (!signal.aborted) setForecast((last) => ({ ...last, failed: true })) },
      ),
      api.waterSources(farmId, signal).then(
        (data) => { if (!signal.aborted) setWater({ data, failed: false }) },
        () => { if (!signal.aborted) setWater((last) => ({ ...last, failed: true })) },
      ),
    ])
  }, [farmId])
  // the server averages the last 24 hours per hour, so the browser no longer downloads every plot's readings
  const loadHistory = useCallback(async (signal: AbortSignal) => {
    if (!plotKey) return
    try {
      const result = await api.moisture24h(farmId, signal)
      if (signal.aborted) return
      setHistory({ data: result.hours, failed: false, plotKey })
    } catch {
      if (signal.aborted) return
      setHistory((last) => ({ data: last?.plotKey === plotKey ? last.data : null, failed: true, plotKey }))
    }
  }, [farmId, plotKey])

  useDashboardPoll(loadContext, 30_000, revision)
  useDashboardPoll(loadHistory, 30_000, revision)
  return {
    forecast,
    water,
    history: history?.plotKey === plotKey ? history : pending,
  }
}
