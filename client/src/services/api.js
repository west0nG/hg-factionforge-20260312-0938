const BASE = '/api'

export async function postSimulate(factionConfig) {
  const response = await fetch(`${BASE}/simulate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(factionConfig),
  })
  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to start simulation: ${error}`)
  }
  return response.json() // { sim_id: string }
}

export async function getChronicle(simId, params = {}) {
  const searchParams = new URLSearchParams({ sim_id: simId })
  if (params.tick_min !== undefined) searchParams.set('tick_min', params.tick_min)
  if (params.tick_max !== undefined) searchParams.set('tick_max', params.tick_max)
  if (params.faction_ids) {
    const ids = Array.isArray(params.faction_ids) ? params.faction_ids : [params.faction_ids]
    ids.forEach(id => searchParams.append('faction_ids', id))
  }
  const response = await fetch(`${BASE}/chronicle?${searchParams.toString()}`)
  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to fetch chronicle: ${error}`)
  }
  return response.json() // ChronicleResponse
}

export async function postQuery(simId, query) {
  const response = await fetch(`${BASE}/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sim_id: simId, query }),
  })
  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Query failed: ${error}`)
  }
  return response.json() // QueryResponse
}

export async function getExport(simId) {
  const response = await fetch(`${BASE}/chronicle/export?sim_id=${encodeURIComponent(simId)}`)
  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Export failed: ${error}`)
  }
  return response.blob()
}

export async function getHealth() {
  const response = await fetch(`${BASE}/health`)
  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Health check failed: ${error}`)
  }
  return response.json() // { provider, valid }
}
