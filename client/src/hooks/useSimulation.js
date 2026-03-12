import { useState } from 'react'
import { postSimulate } from '../services/api'

export function useSimulation() {
  const [simId, setSimId] = useState(null)
  const [status, setStatus] = useState('idle') // 'idle'|'running'|'complete'|'error'

  async function startSimulation(factionConfig) {
    setStatus('running')
    setSimId(null)
    try {
      const result = await postSimulate(factionConfig)
      setSimId(result.sim_id)
      setStatus('running')
    } catch (err) {
      console.error('Failed to start simulation:', err)
      setStatus('error')
    }
  }

  return { simId, status, setStatus, startSimulation }
}
