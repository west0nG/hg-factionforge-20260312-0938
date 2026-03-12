import { useState, useCallback } from 'react'
import { postQuery } from '../../services/api'
import QueryResult from './QueryResult'

export default function NpcQuery({ simId, simulationStatus }) {
  const [queryText, setQueryText] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  const isDisabled = simulationStatus !== 'complete'

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault()
      if (!queryText.trim() || isDisabled || isLoading) return

      setIsLoading(true)
      setResult(null)
      setError(null)

      try {
        const response = await postQuery(simId, queryText.trim())
        setResult(response)

        // Dispatch faction highlight event
        if (response.source_events && response.source_events.length > 0) {
          window.dispatchEvent(
            new CustomEvent('faction-highlight', {
              detail: {
                eventIds: response.source_events.map((e) => e.event_id),
              },
            })
          )
        }
      } catch (err) {
        setError(err.message || 'Query failed. Please try again.')
      } finally {
        setIsLoading(false)
      }
    },
    [simId, queryText, isDisabled, isLoading]
  )

  return (
    <div className="bg-gray-800 rounded-lg p-4">
      {/* Header */}
      <div className="mb-4">
        <h2 className="text-lg font-bold text-white">NPC Query Interface</h2>
        <p className="text-sm text-gray-400">Ask your world's history anything</p>
      </div>

      {/* Query Form */}
      <form onSubmit={handleSubmit} className="space-y-2">
        <div className="flex gap-2">
          <input
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Ask anything about your world's history…"
            disabled={isDisabled}
            className="flex-1 bg-gray-700 text-white placeholder-gray-500 border border-gray-600 rounded px-3 py-2 text-sm focus:outline-none focus:border-faction-highlight disabled:opacity-50 disabled:cursor-not-allowed"
          />
          <button
            type="submit"
            disabled={isDisabled || isLoading || !queryText.trim()}
            className="px-4 py-2 bg-faction-highlight hover:bg-yellow-400 text-gray-900 font-semibold rounded text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <svg
                  className="animate-spin h-4 w-4"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                  />
                </svg>
                Asking…
              </span>
            ) : (
              'Ask'
            )}
          </button>
        </div>

        {/* Disabled tooltip */}
        {isDisabled && (
          <p className="text-xs text-gray-500 italic">
            Query available after simulation completes
          </p>
        )}
      </form>

      {/* Error */}
      {error && (
        <div className="mt-3 p-3 bg-red-900 border border-red-700 rounded text-red-200 text-sm">
          {error}
        </div>
      )}

      {/* Result */}
      {result && <QueryResult response={result} />}
    </div>
  )
}
