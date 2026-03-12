import { useState, useEffect, useRef } from 'react'

export function useSSEStream(simId) {
  const [liveEvents, setLiveEvents] = useState([])
  const [streamComplete, setStreamComplete] = useState(false)
  const eventSourceRef = useRef(null)

  useEffect(() => {
    if (!simId) return

    // Reset state for new simulation
    setLiveEvents([])
    setStreamComplete(false)

    const url = `/api/simulate/stream?sim_id=${encodeURIComponent(simId)}`
    const es = new EventSource(url)
    eventSourceRef.current = es

    es.onmessage = (evt) => {
      try {
        const parsed = JSON.parse(evt.data)
        if (parsed.type === 'simulation_complete') {
          setStreamComplete(true)
          es.close()
        } else if (parsed.type === 'tick_event' || parsed.type === 'tick_progress') {
          if (parsed.data) {
            setLiveEvents(prev => [...prev, parsed.data])
          }
        }
      } catch (err) {
        console.error('SSE parse error:', err)
      }
    }

    es.onerror = (err) => {
      console.error('SSE connection error:', err)
      es.close()
    }

    return () => {
      es.close()
      eventSourceRef.current = null
    }
  }, [simId])

  return { liveEvents, streamComplete }
}
