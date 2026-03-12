import React from 'react'

export default function TickScrubber({ maxTick, currentTick, onTickChange, disabled }) {
  const isLive = currentTick === null || currentTick === undefined || currentTick >= maxTick

  const handleChange = (e) => {
    const val = parseInt(e.target.value, 10)
    if (onTickChange) onTickChange(val)
  }

  return (
    <div className="bg-gray-800 rounded-lg p-4">
      <div className="flex items-center gap-4">
        <span className="text-gray-400 text-sm font-medium whitespace-nowrap">Timeline</span>
        <input
          type="range"
          min={0}
          max={maxTick || 0}
          value={currentTick !== null && currentTick !== undefined ? currentTick : (maxTick || 0)}
          onChange={handleChange}
          disabled={disabled || !maxTick}
          className="flex-1 h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-yellow-400 disabled:opacity-50 disabled:cursor-not-allowed"
        />
        <div className="flex items-center gap-2 min-w-[120px]">
          {isLive ? (
            <span className="inline-flex items-center gap-1 text-green-400 text-sm font-semibold">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              Live
            </span>
          ) : (
            <span className="text-yellow-400 text-sm font-semibold">
              Tick {currentTick} / {maxTick}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
