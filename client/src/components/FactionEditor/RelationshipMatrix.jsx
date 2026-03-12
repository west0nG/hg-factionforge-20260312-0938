export default function RelationshipMatrix({ factions, relationships, onChange, disabled }) {
  if (!factions || factions.length < 2) {
    return (
      <div className="bg-gray-800 border border-gray-700 rounded-lg p-4">
        <p className="text-gray-400 text-sm">Add at least 2 factions to configure relationships</p>
      </div>
    )
  }

  // Derive all n*(n-1)/2 pairs
  const pairs = []
  for (let i = 0; i < factions.length; i++) {
    for (let j = i + 1; j < factions.length; j++) {
      pairs.push([factions[i], factions[j]])
    }
  }

  function getRelationship(aId, bId) {
    return relationships.find(r =>
      (r.faction_a_id === aId && r.faction_b_id === bId) ||
      (r.faction_a_id === bId && r.faction_b_id === aId)
    ) || { faction_a_id: aId, faction_b_id: bId, status: 'neutral', tension: 50 }
  }

  function updateRelationship(aId, bId, field, value) {
    const existing = relationships.find(r =>
      (r.faction_a_id === aId && r.faction_b_id === bId) ||
      (r.faction_a_id === bId && r.faction_b_id === aId)
    )
    let updated
    if (existing) {
      updated = relationships.map(r => {
        if (
          (r.faction_a_id === aId && r.faction_b_id === bId) ||
          (r.faction_a_id === bId && r.faction_b_id === aId)
        ) {
          return { ...r, [field]: value }
        }
        return r
      })
    } else {
      const newRel = { faction_a_id: aId, faction_b_id: bId, status: 'neutral', tension: 50, [field]: value }
      updated = [...relationships, newRel]
    }
    onChange(updated)
  }

  function statusColor(status) {
    if (status === 'allied') return 'text-faction-allied'
    if (status === 'hostile') return 'text-faction-hostile'
    return 'text-faction-neutral'
  }

  return (
    <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 space-y-3">
      <h3 className="text-white font-semibold text-sm">Relationships</h3>
      <div className="space-y-3">
        {pairs.map(([factionA, factionB]) => {
          const rel = getRelationship(factionA.id, factionB.id)
          return (
            <div key={`${factionA.id}-${factionB.id}`} className="bg-gray-700/50 rounded p-3 space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-white text-sm font-medium">{factionA.name || factionA.id}</span>
                <span className="text-gray-400 text-xs">↔</span>
                <span className="text-white text-sm font-medium">{factionB.name || factionB.id}</span>
              </div>
              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex items-center gap-2">
                  <label className="text-xs text-gray-400">Status:</label>
                  <select
                    value={rel.status}
                    onChange={e => updateRelationship(factionA.id, factionB.id, 'status', e.target.value)}
                    disabled={disabled}
                    className={`bg-gray-700 border border-gray-600 rounded px-2 py-1 text-xs focus:outline-none focus:border-faction-highlight disabled:opacity-50 ${statusColor(rel.status)}`}
                  >
                    <option value="allied" className="text-faction-allied">Allied</option>
                    <option value="neutral" className="text-faction-neutral">Neutral</option>
                    <option value="hostile" className="text-faction-hostile">Hostile</option>
                  </select>
                </div>
                <div className="flex items-center gap-2 flex-1 min-w-32">
                  <label className="text-xs text-gray-400 whitespace-nowrap">
                    Tension: <span className="font-mono text-faction-highlight">{rel.tension}</span>
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={rel.tension}
                    onChange={e => updateRelationship(factionA.id, factionB.id, 'tension', Number(e.target.value))}
                    disabled={disabled}
                    className="flex-1 accent-faction-highlight disabled:opacity-50"
                  />
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
