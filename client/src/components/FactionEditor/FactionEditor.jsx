import { useState, useEffect } from 'react'
import { useSimulation } from '../../hooks/useSimulation'
import { getHealth } from '../../services/api'
import FactionForm from './FactionForm'
import RelationshipMatrix from './RelationshipMatrix'
import ExampleWorldLoader from './ExampleWorldLoader'

let _idCounter = 1
function generateId() {
  return `faction-${Date.now()}-${_idCounter++}`
}

function blankFaction() {
  return {
    id: generateId(),
    name: '',
    strength: 50,
    resources: 50,
    territory: [],
    traits: [],
  }
}

export default function FactionEditor({ onSimulationStart }) {
  const [factionConfig, setFactionConfig] = useState({
    factions: [],
    relationships: [],
    sim_config: { ticks: 80, llm_provider: 'anthropic' },
  })
  const [apiKeyStatus, setApiKeyStatus] = useState(null) // null | { provider, valid } | { error }
  const [validationError, setValidationError] = useState(null)

  const { simId, status, startSimulation } = useSimulation()

  const isRunning = status === 'running'

  useEffect(() => {
    getHealth()
      .then(data => setApiKeyStatus(data))
      .catch(() => setApiKeyStatus({ error: true }))
  }, [])

  useEffect(() => {
    if (simId && status === 'running') {
      if (onSimulationStart) {
        onSimulationStart(simId, status)
      }
    }
  }, [simId, status])

  function handleLoadExample(preset) {
    setFactionConfig(preset)
    setValidationError(null)
  }

  function handleFactionChange(index, updated) {
    const factions = factionConfig.factions.map((f, i) => i === index ? updated : f)
    setFactionConfig(prev => ({ ...prev, factions }))
  }

  function handleFactionRemove(index) {
    const removedId = factionConfig.factions[index].id
    const factions = factionConfig.factions.filter((_, i) => i !== index)
    const relationships = factionConfig.relationships.filter(
      r => r.faction_a_id !== removedId && r.faction_b_id !== removedId
    )
    setFactionConfig(prev => ({ ...prev, factions, relationships }))
  }

  function handleAddFaction() {
    setFactionConfig(prev => ({
      ...prev,
      factions: [...prev.factions, blankFaction()],
    }))
  }

  function handleRelationshipsChange(relationships) {
    setFactionConfig(prev => ({ ...prev, relationships }))
  }

  function handleProviderChange(llm_provider) {
    setFactionConfig(prev => ({
      ...prev,
      sim_config: { ...prev.sim_config, llm_provider },
    }))
  }

  function handleTicksChange(ticks) {
    setFactionConfig(prev => ({
      ...prev,
      sim_config: { ...prev.sim_config, ticks: Number(ticks) },
    }))
  }

  async function handleRunSimulation() {
    setValidationError(null)
    if (factionConfig.factions.length < 2) {
      setValidationError('Add at least 2 factions to run a simulation.')
      return
    }
    await startSimulation(factionConfig)
  }

  return (
    <div className="space-y-6">
      {/* API Key Status Banner */}
      {apiKeyStatus && (
        <div className={`border rounded-lg px-4 py-3 text-sm flex items-center gap-2 ${
          apiKeyStatus.error || !apiKeyStatus.valid
            ? 'bg-red-900/20 border-red-500 text-red-300'
            : 'bg-green-900/20 border-green-500 text-green-300'
        }`}>
          {apiKeyStatus.error || !apiKeyStatus.valid ? (
            <>
              <span className="text-red-400">⚠</span>
              <span>API key not detected or invalid. Simulation may fail.</span>
            </>
          ) : (
            <>
              <span className="text-green-400">✓</span>
              <span>API key detected: {apiKeyStatus.provider} ✓</span>
            </>
          )}
        </div>
      )}

      {/* Example World Loader */}
      <div className="flex items-center gap-3">
        <ExampleWorldLoader onLoad={handleLoadExample} disabled={isRunning} />
        <span className="text-gray-500 text-sm">or build your own world below</span>
      </div>

      {/* Faction List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-white font-semibold">Factions ({factionConfig.factions.length})</h2>
          <button
            onClick={handleAddFaction}
            disabled={isRunning}
            className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-white text-sm rounded border border-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            + Add Faction
          </button>
        </div>

        {factionConfig.factions.length === 0 && (
          <p className="text-gray-500 text-sm">No factions yet. Load an example world or add factions manually.</p>
        )}

        {factionConfig.factions.map((faction, index) => (
          <FactionForm
            key={faction.id}
            faction={faction}
            onChange={updated => handleFactionChange(index, updated)}
            onRemove={() => handleFactionRemove(index)}
            disabled={isRunning}
          />
        ))}
      </div>

      {/* Relationship Matrix */}
      <RelationshipMatrix
        factions={factionConfig.factions}
        relationships={factionConfig.relationships}
        onChange={handleRelationshipsChange}
        disabled={isRunning}
      />

      {/* Sim Config */}
      <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 space-y-4">
        <h3 className="text-white font-semibold text-sm">Simulation Config</h3>

        <div>
          <label className="block text-sm text-gray-300 mb-1">LLM Provider</label>
          <select
            value={factionConfig.sim_config.llm_provider}
            onChange={e => handleProviderChange(e.target.value)}
            disabled={isRunning}
            className="bg-gray-700 border border-gray-600 rounded px-3 py-1.5 text-white text-sm focus:outline-none focus:border-faction-highlight disabled:opacity-50"
          >
            <option value="anthropic">Anthropic</option>
            <option value="openai">OpenAI</option>
          </select>
        </div>

        <div>
          <label className="block text-sm text-gray-300 mb-1">
            Ticks: <span className="font-mono text-faction-highlight">{factionConfig.sim_config.ticks}</span>
          </label>
          <input
            type="range"
            min={10}
            max={200}
            value={factionConfig.sim_config.ticks}
            onChange={e => handleTicksChange(e.target.value)}
            disabled={isRunning}
            className="w-full accent-faction-highlight disabled:opacity-50"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-0.5">
            <span>10</span>
            <span>200</span>
          </div>
        </div>
      </div>

      {/* Validation Error */}
      {validationError && (
        <div className="bg-red-900/20 border border-red-500 rounded-lg px-4 py-3 text-red-300 text-sm">
          {validationError}
        </div>
      )}

      {/* Run Simulation Button */}
      <button
        onClick={handleRunSimulation}
        disabled={isRunning}
        className="w-full py-3 bg-faction-highlight hover:bg-yellow-400 text-black font-bold rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-base"
      >
        {isRunning ? 'Simulation Running...' : 'Run Simulation'}
      </button>
    </div>
  )
}
