export default function FactionForm({ faction, onChange, onRemove, disabled }) {
  function handleField(field, value) {
    onChange({ ...faction, [field]: value })
  }

  function handleTerritory(value) {
    const arr = value.split(',').map(s => s.trim()).filter(Boolean)
    onChange({ ...faction, territory: arr, _territoryRaw: value })
  }

  function handleTraits(value) {
    const arr = value.split(',').map(s => s.trim()).filter(Boolean)
    onChange({ ...faction, traits: arr, _traitsRaw: value })
  }

  const territoryDisplay = faction._territoryRaw !== undefined
    ? faction._territoryRaw
    : (faction.territory || []).join(', ')

  const traitsDisplay = faction._traitsRaw !== undefined
    ? faction._traitsRaw
    : (faction.traits || []).join(', ')

  return (
    <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-500 font-mono">id: {faction.id}</span>
        <button
          onClick={onRemove}
          disabled={disabled}
          className="text-xs text-red-400 hover:text-red-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Remove
        </button>
      </div>

      <div>
        <label className="block text-sm text-gray-300 mb-1">Name</label>
        <input
          type="text"
          value={faction.name || ''}
          onChange={e => handleField('name', e.target.value)}
          disabled={disabled}
          className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-1.5 text-white text-sm focus:outline-none focus:border-faction-highlight disabled:opacity-50"
          placeholder="Faction name"
        />
      </div>

      <div>
        <label className="block text-sm text-gray-300 mb-1">
          Strength: <span className="text-faction-highlight font-mono">{faction.strength ?? 50}</span>
        </label>
        <input
          type="range"
          min={0}
          max={100}
          value={faction.strength ?? 50}
          onChange={e => handleField('strength', Number(e.target.value))}
          disabled={disabled}
          className="w-full accent-faction-highlight disabled:opacity-50"
        />
      </div>

      <div>
        <label className="block text-sm text-gray-300 mb-1">
          Resources: <span className="text-faction-highlight font-mono">{faction.resources ?? 50}</span>
        </label>
        <input
          type="range"
          min={0}
          max={100}
          value={faction.resources ?? 50}
          onChange={e => handleField('resources', Number(e.target.value))}
          disabled={disabled}
          className="w-full accent-faction-highlight disabled:opacity-50"
        />
      </div>

      <div>
        <label className="block text-sm text-gray-300 mb-1">Territory (comma-separated)</label>
        <input
          type="text"
          value={territoryDisplay}
          onChange={e => handleTerritory(e.target.value)}
          disabled={disabled}
          className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-1.5 text-white text-sm focus:outline-none focus:border-faction-highlight disabled:opacity-50"
          placeholder="e.g. Northern Reaches, Iron Mines"
        />
      </div>

      <div>
        <label className="block text-sm text-gray-300 mb-1">Traits (comma-separated)</label>
        <input
          type="text"
          value={traitsDisplay}
          onChange={e => handleTraits(e.target.value)}
          disabled={disabled}
          className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-1.5 text-white text-sm focus:outline-none focus:border-faction-highlight disabled:opacity-50"
          placeholder="e.g. expansionist, militaristic"
        />
      </div>
    </div>
  )
}
