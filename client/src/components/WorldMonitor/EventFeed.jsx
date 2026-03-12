import React, { useEffect, useRef } from 'react'

const EVENT_TYPE_STYLES = {
  war_declared: 'bg-red-700 text-red-100',
  alliance_formed: 'bg-green-700 text-green-100',
  treaty_signed: 'bg-blue-700 text-blue-100',
  betrayal: 'bg-purple-700 text-purple-100',
  territory_seized: 'bg-orange-700 text-orange-100',
  raid: 'bg-orange-700 text-orange-100',
  resource_collapse: 'bg-yellow-700 text-yellow-100',
}

const DEFAULT_EVENT_STYLE = 'bg-gray-600 text-gray-100'

function getEventTypeStyle(eventType) {
  return EVENT_TYPE_STYLES[eventType] || DEFAULT_EVENT_STYLE
}

function formatEventType(eventType) {
  if (!eventType) return 'event'
  return eventType.replace(/_/g, ' ')
}

export default function EventFeed({ events, highlightedEventIds }) {
  const containerRef = useRef(null)
  const highlightedRefs = useRef({})

  // Scroll highlighted events into view when highlightedEventIds changes
  useEffect(() => {
    if (!highlightedEventIds || highlightedEventIds.size === 0) return
    // Find the first highlighted event and scroll to it
    for (const id of highlightedEventIds) {
      const el = highlightedRefs.current[id]
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
        break
      }
    }
  }, [highlightedEventIds])

  if (!events || events.length === 0) {
    return (
      <div className="bg-gray-800 rounded-lg p-4">
        <h3 className="text-gray-300 font-semibold mb-3">Event Feed</h3>
        <div className="text-gray-500 text-sm text-center py-8">
          No events yet — start a simulation
        </div>
      </div>
    )
  }

  // Most recent events at top
  const sortedEvents = [...events].sort((a, b) => {
    const tickA = a.tick ?? 0
    const tickB = b.tick ?? 0
    return tickB - tickA
  })

  return (
    <div className="bg-gray-800 rounded-lg p-4">
      <h3 className="text-gray-300 font-semibold mb-3">
        Event Feed
        <span className="ml-2 text-xs text-gray-500">({events.length} events)</span>
      </h3>
      <div
        ref={containerRef}
        className="max-h-72 overflow-y-auto space-y-2 pr-1"
        style={{ scrollbarColor: '#4b5563 #1f2937' }}
      >
        {sortedEvents.map((event, idx) => {
          const eventId = event.event_id || event.id || `${event.tick}-${idx}`
          const isHighlighted = highlightedEventIds && highlightedEventIds.has(String(eventId))

          return (
            <div
              key={eventId}
              ref={(el) => {
                if (el) highlightedRefs.current[String(eventId)] = el
                else delete highlightedRefs.current[String(eventId)]
              }}
              className={`rounded p-2 border transition-all duration-200 cursor-default ${
                isHighlighted
                  ? 'border-yellow-400 bg-gray-700 shadow-lg shadow-yellow-400/20'
                  : 'border-transparent bg-gray-750 hover:bg-gray-700 hover:border-gray-600'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="inline-block bg-gray-600 text-gray-200 text-xs font-mono rounded px-1.5 py-0.5 min-w-[48px] text-center">
                  T{event.tick ?? '?'}
                </span>
                <span
                  className={`inline-block text-xs font-medium rounded px-1.5 py-0.5 ${getEventTypeStyle(event.event_type)}`}
                >
                  {formatEventType(event.event_type)}
                </span>
                {event.faction_ids && event.faction_ids.length > 0 && (
                  <span className="text-gray-500 text-xs">
                    {event.faction_ids.join(', ')}
                  </span>
                )}
              </div>
              <p className="text-gray-300 text-sm leading-relaxed">
                {event.narration || event.description || '(no description)'}
              </p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
