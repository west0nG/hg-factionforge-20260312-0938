import CurlSnippet from './CurlSnippet'

const EVENT_TYPE_COLORS = {
  war_declared: 'bg-red-900 text-red-200',
  alliance_formed: 'bg-green-900 text-green-200',
  treaty_signed: 'bg-blue-900 text-blue-200',
  betrayal: 'bg-purple-900 text-purple-200',
  territory_seized: 'bg-orange-900 text-orange-200',
  raid: 'bg-orange-900 text-orange-200',
  resource_collapse: 'bg-yellow-900 text-yellow-200',
}

function getEventTypeColor(eventType) {
  return EVENT_TYPE_COLORS[eventType] || 'bg-gray-700 text-gray-200'
}

export default function QueryResult({ response }) {
  const { query, answer, source_events = [], faction_ids_mentioned = [] } = response

  return (
    <div className="mt-4 space-y-4">
      {/* Answer */}
      <blockquote className="border-l-4 border-faction-highlight pl-4 py-2 bg-gray-700 rounded-r-lg">
        <p className="text-gray-100 leading-relaxed">{answer}</p>
        {faction_ids_mentioned.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {faction_ids_mentioned.map((id) => (
              <span key={id} className="text-xs px-2 py-0.5 bg-gray-600 text-gray-300 rounded">
                {id}
              </span>
            ))}
          </div>
        )}
      </blockquote>

      {/* Source Events */}
      {source_events.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-2">
            Source Events
          </h4>
          <div className="space-y-2">
            {source_events.map((event) => (
              <div
                key={event.event_id}
                className="bg-gray-700 rounded p-3 flex items-start gap-3"
              >
                <span className="shrink-0 text-xs font-mono bg-gray-600 text-gray-300 px-2 py-1 rounded">
                  T{event.tick}
                </span>
                <div className="flex-1 min-w-0">
                  <span
                    className={`inline-block text-xs px-2 py-0.5 rounded mb-1 ${getEventTypeColor(event.event_type)}`}
                  >
                    {event.event_type}
                  </span>
                  <p className="text-sm text-gray-300 truncate">
                    {event.narration.slice(0, 100)}
                    {event.narration.length > 100 ? '…' : ''}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Curl Snippet */}
      <CurlSnippet simId={response.sim_id || ''} query={query} />
    </div>
  )
}
