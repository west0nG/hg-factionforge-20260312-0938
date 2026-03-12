import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { useChronicle } from '../../hooks/useChronicle'
import { getExport } from '../../services/api'
import FactionGraph from './FactionGraph'
import EventFeed from './EventFeed'
import FactionStatePanel from './FactionStatePanel'
import TickScrubber from './TickScrubber'

function deriveFactionStatesFromEvents(events) {
  // Build latest faction states from events that carry faction_states
  const stateMap = {}
  for (const event of events) {
    if (event.faction_states) {
      for (const fs of event.faction_states) {
        stateMap[fs.faction_id || fs.id] = fs
      }
    }
  }
  return Object.values(stateMap)
}

function deriveRelationshipsFromEvents(events) {
  // Build latest relationships from events that carry relationship data
  const relMap = {}
  for (const event of events) {
    if (event.relationships) {
      for (const rel of event.relationships) {
        const key = [rel.faction_a || rel.source, rel.faction_b || rel.target].sort().join('--')
        relMap[key] = rel
      }
    }
  }
  return Object.values(relMap)
}

function getMaxTick(events) {
  if (!events || events.length === 0) return 0
  return Math.max(...events.map((e) => e.tick ?? 0))
}

export default function WorldMonitor({ simId, simulationStatus, liveEvents, streamComplete }) {
  const [historicalTick, setHistoricalTick] = useState(null)
  const [highlightedEventIds, setHighlightedEventIds] = useState(new Set())

  // Listen for faction-highlight CustomEvent from NpcQuery
  useEffect(() => {
    const handler = (e) => {
      const ids = e.detail?.eventIds
      if (ids && Array.isArray(ids)) {
        setHighlightedEventIds(new Set(ids.map(String)))
      } else if (e.detail?.eventId) {
        setHighlightedEventIds(new Set([String(e.detail.eventId)]))
      }
    }
    window.addEventListener('faction-highlight', handler)
    return () => window.removeEventListener('faction-highlight', handler)
  }, [])

  // Use chronicle hook when in historical mode or when sim is complete
  const isHistoricalMode = historicalTick !== null
  const chronicleParams = useMemo(
    () => (isHistoricalMode ? { tick_max: historicalTick } : {}),
    [isHistoricalMode, historicalTick]
  )
  const { events: historicalEvents, factionStates: historicalFactionStates } = useChronicle(
    isHistoricalMode ? simId : null,
    chronicleParams
  )

  // Determine active data source
  const activeEvents = isHistoricalMode ? historicalEvents : (liveEvents || [])

  // Derive faction states from live events if not in historical mode
  const liveFactionStates = useMemo(
    () => deriveFactionStatesFromEvents(activeEvents),
    [activeEvents]
  )
  const activeFactionStates = isHistoricalMode ? historicalFactionStates : liveFactionStates

  // Derive relationships
  const activeRelationships = useMemo(
    () => deriveRelationshipsFromEvents(activeEvents),
    [activeEvents]
  )

  const maxTick = getMaxTick(liveEvents || [])
  const currentTick = historicalTick !== null ? historicalTick : maxTick

  const handleTickChange = useCallback((tick) => {
    if (tick >= maxTick) {
      setHistoricalTick(null)
    } else {
      setHistoricalTick(tick)
    }
  }, [maxTick])

  const handleExport = useCallback(async () => {
    if (!simId) return
    try {
      const blob = await getExport(simId)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'chronicle.json'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Export failed:', err)
    }
  }, [simId])

  if (!simId) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-gray-500">
        <svg className="w-16 h-16 mb-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064" />
        </svg>
        <p className="text-lg font-medium">Run a simulation to see the world come alive</p>
      </div>
    )
  }

  const tickCount = maxTick

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between bg-gray-800 rounded-lg p-4">
        <div className="flex items-center gap-3">
          <h2 className="text-white font-bold text-lg">FactionForge Monitor</h2>
          <span className="inline-flex items-center gap-1 bg-gray-700 text-gray-300 text-xs font-mono rounded-full px-2.5 py-1">
            <span className="text-yellow-400">⚡</span>
            {tickCount} ticks
          </span>
          {!streamComplete && simulationStatus === 'running' && (
            <span className="inline-flex items-center gap-1 text-green-400 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              Simulating
            </span>
          )}
          {streamComplete && (
            <span className="inline-flex items-center gap-1 text-blue-400 text-xs font-semibold">
              ✓ Complete
            </span>
          )}
        </div>
        <button
          onClick={handleExport}
          className="flex items-center gap-2 bg-gray-700 hover:bg-gray-600 text-gray-200 text-sm font-medium rounded px-3 py-1.5 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          Export Chronicle JSON
        </button>
      </div>

      {/* Graph + State Panel side by side on wider screens */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <FactionGraph
            factions={activeFactionStates}
            relationships={activeRelationships}
          />
        </div>
        <div>
          <FactionStatePanel factionStates={activeFactionStates} />
        </div>
      </div>

      {/* Tick Scrubber */}
      <TickScrubber
        maxTick={maxTick}
        currentTick={isHistoricalMode ? historicalTick : null}
        onTickChange={handleTickChange}
        disabled={simulationStatus === 'running' && !streamComplete}
      />

      {/* Event Feed */}
      <EventFeed
        events={activeEvents}
        highlightedEventIds={highlightedEventIds}
      />
    </div>
  )
}
