import React from 'react'

function ProgressBar({ value, max = 100, colorClass = 'bg-blue-500' }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100))
  return (
    <div className="w-full bg-gray-600 rounded-full h-2">
      <div
        className={`h-2 rounded-full transition-all duration-300 ${colorClass}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

export default function FactionStatePanel({ factionStates }) {
  if (!factionStates || factionStates.length === 0) {
    return (
      <div className="bg-gray-800 rounded-lg p-4">
        <h3 className="text-gray-300 font-semibold mb-3">Faction States</h3>
        <div className="text-gray-500 text-sm text-center py-8">No faction data</div>
      </div>
    )
  }

  return (
    <div className="bg-gray-800 rounded-lg p-4">
      <h3 className="text-gray-300 font-semibold mb-3">Faction States</h3>
      <div className="space-y-4 max-h-72 overflow-y-auto pr-1" style={{ scrollbarColor: '#4b5563 #1f2937' }}>
        {factionStates.map((faction) => {
          const factionId = faction.faction_id || faction.id
          const territories = Array.isArray(faction.territory)
            ? faction.territory
            : typeof faction.territory === 'string'
            ? [faction.territory]
            : []

          return (
            <div key={factionId} className="bg-gray-750 rounded p-3 border border-gray-700">
              <div className="font-bold text-gray-100 mb-2 text-sm">{faction.name || factionId}</div>

              <div className="space-y-2">
                <div>
                  <div className="flex justify-between text-xs text-gray-400 mb-1">
                    <span>Strength</span>
                    <span>{Math.round(faction.strength ?? 0)}</span>
                  </div>
                  <ProgressBar
                    value={faction.strength ?? 0}
                    max={100}
                    colorClass="bg-red-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs text-gray-400 mb-1">
                    <span>Resources</span>
                    <span>{Math.round(faction.resources ?? 0)}</span>
                  </div>
                  <ProgressBar
                    value={faction.resources ?? 0}
                    max={100}
                    colorClass="bg-yellow-500"
                  />
                </div>

                {territories.length > 0 && (
                  <div>
                    <div className="text-xs text-gray-400 mb-1">Territory</div>
                    <div className="flex flex-wrap gap-1">
                      {territories.map((t, i) => (
                        <span
                          key={i}
                          className="inline-block bg-gray-600 text-gray-200 text-xs rounded px-1.5 py-0.5"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
