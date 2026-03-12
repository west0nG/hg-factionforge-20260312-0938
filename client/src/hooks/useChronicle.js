import { useState, useEffect, useRef } from 'react'
import { getChronicle } from '../services/api'

export function useChronicle(simId, params = {}) {
  const [events, setEvents] = useState([])
  const [factionStates, setFactionStates] = useState([])
  const [loading, setLoading] = useState(false)
  const debounceRef = useRef(null)
  const paramsRef = useRef(params)

  useEffect(() => {
    paramsRef.current = params
  })

  useEffect(() => {
    if (!simId) return

    // Debounce param changes by 300ms
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }

    debounceRef.current = setTimeout(async () => {
      setLoading(true)
      try {
        const response = await getChronicle(simId, paramsRef.current)
        setEvents(response.events || [])
        setFactionStates(response.faction_states || [])
      } catch (err) {
        console.error('Failed to fetch chronicle:', err)
        setEvents([])
        setFactionStates([])
      } finally {
        setLoading(false)
      }
    }, 300)

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
      }
    }
  }, [simId, JSON.stringify(params)])

  return { events, factionStates, loading }
}
