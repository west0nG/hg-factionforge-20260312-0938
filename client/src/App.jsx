import { useState, useEffect } from 'react'
import FactionEditor from './components/FactionEditor/FactionEditor'
import WorldMonitor from './components/WorldMonitor/WorldMonitor'
import NpcQuery from './components/NpcQuery/NpcQuery'
import { useSSEStream } from './hooks/useSSEStream'

export default function App() {
  const [simId, setSimId] = useState(null)
  const [simulationStatus, setSimulationStatus] = useState('idle')
  const { liveEvents, streamComplete } = useSSEStream(simId)

  const handleSimulationStart = (newSimId, status) => {
    setSimId(newSimId)
    setSimulationStatus(status)
  }

  // Update status to 'complete' when stream finishes
  useEffect(() => {
    if (streamComplete) {
      setSimulationStatus('complete')
    }
  }, [streamComplete])

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 px-6 py-4">
        <h1 className="text-2xl font-bold text-white">FactionForge</h1>
        <p className="text-gray-400 text-sm">AI-Powered Faction History Engine</p>
      </header>

      {/* Main layout: left panel (editor) + right panel (monitor) */}
      <div className="flex h-[calc(100vh-80px)]">
        {/* Left: Faction Editor */}
        <div className="w-1/3 border-r border-gray-700 overflow-y-auto p-4">
          <FactionEditor onSimulationStart={handleSimulationStart} />
        </div>

        {/* Right: World Monitor + NPC Query */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4">
            <WorldMonitor
              simId={simId}
              simulationStatus={simulationStatus}
              liveEvents={liveEvents}
              streamComplete={streamComplete}
            />
          </div>
          <div className="border-t border-gray-700 p-4 max-h-64 overflow-y-auto">
            <NpcQuery simId={simId} simulationStatus={simulationStatus} />
          </div>
        </div>
      </div>
    </div>
  )
}
