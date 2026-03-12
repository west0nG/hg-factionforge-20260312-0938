import React, { useEffect, useRef } from 'react'
import * as d3 from 'd3'

const WIDTH = 500
const HEIGHT = 400

const REL_COLORS = {
  allied: '#22c55e',
  neutral: '#6b7280',
  hostile: '#ef4444',
}

function getRelColor(status) {
  return REL_COLORS[status] || REL_COLORS.neutral
}

export default function FactionGraph({ factions, relationships }) {
  const svgRef = useRef(null)
  const simulationRef = useRef(null)
  const dataRef = useRef({ nodes: [], links: [] })

  useEffect(() => {
    if (!svgRef.current) return

    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove()

    // Add pulse keyframes via a defs/style element
    svg.append('defs').append('style').text(`
      @keyframes edgePulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.3; }
      }
      .pulse-edge {
        animation: edgePulse 0.8s ease-in-out infinite;
      }
    `)

    const linkGroup = svg.append('g').attr('class', 'links')
    const nodeGroup = svg.append('g').attr('class', 'nodes')
    const labelGroup = svg.append('g').attr('class', 'labels')

    const nodes = (factions || []).map((f) => ({
      id: f.faction_id || f.id,
      name: f.name || f.faction_id || f.id,
      strength: f.strength ?? 50,
    }))

    const links = (relationships || []).map((r) => ({
      source: r.faction_a || r.source,
      target: r.faction_b || r.target,
      status: r.status || 'neutral',
      tension: r.tension ?? 50,
    }))

    dataRef.current = { nodes, links }

    if (nodes.length === 0) {
      svg
        .append('text')
        .attr('x', WIDTH / 2)
        .attr('y', HEIGHT / 2)
        .attr('text-anchor', 'middle')
        .attr('fill', '#6b7280')
        .attr('font-size', 14)
        .text('No faction data')
      return
    }

    const simulation = d3
      .forceSimulation(nodes)
      .force(
        'link',
        d3
          .forceLink(links)
          .id((d) => d.id)
          .distance(120)
      )
      .force('charge', d3.forceManyBody().strength(-300))
      .force('center', d3.forceCenter(WIDTH / 2, HEIGHT / 2))
      .force('collision', d3.forceCollide().radius((d) => (d.strength / 5 + 8) + 12))

    simulationRef.current = simulation

    const linkEls = linkGroup
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke', (d) => getRelColor(d.status))
      .attr('stroke-width', (d) => Math.max(1, (d.tension || 0) / 10))
      .attr('class', (d) => (d.status === 'hostile' ? 'pulse-edge' : ''))

    const nodeEls = nodeGroup
      .selectAll('circle')
      .data(nodes)
      .join('circle')
      .attr('r', (d) => d.strength / 5 + 8)
      .attr('fill', '#374151')
      .attr('stroke', '#9ca3af')
      .attr('stroke-width', 1.5)
      .call(
        d3
          .drag()
          .on('start', (event, d) => {
            if (!event.active) simulation.alphaTarget(0.3).restart()
            d.fx = d.x
            d.fy = d.y
          })
          .on('drag', (event, d) => {
            d.fx = event.x
            d.fy = event.y
          })
          .on('end', (event, d) => {
            if (!event.active) simulation.alphaTarget(0)
            d.fx = null
            d.fy = null
          })
      )

    const labelEls = labelGroup
      .selectAll('text')
      .data(nodes)
      .join('text')
      .attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'central')
      .attr('fill', '#e5e7eb')
      .attr('font-size', 11)
      .attr('pointer-events', 'none')
      .text((d) => d.name)

    simulation.on('tick', () => {
      const clamp = (val, lo, hi) => Math.max(lo, Math.min(hi, val))

      linkEls
        .attr('x1', (d) => clamp(d.source.x, 0, WIDTH))
        .attr('y1', (d) => clamp(d.source.y, 0, HEIGHT))
        .attr('x2', (d) => clamp(d.target.x, 0, WIDTH))
        .attr('y2', (d) => clamp(d.target.y, 0, HEIGHT))

      nodeEls
        .attr('cx', (d) => {
          const r = d.strength / 5 + 8
          d.x = clamp(d.x, r, WIDTH - r)
          return d.x
        })
        .attr('cy', (d) => {
          const r = d.strength / 5 + 8
          d.y = clamp(d.y, r, HEIGHT - r)
          return d.y
        })

      labelEls.attr('x', (d) => d.x).attr('y', (d) => d.y)
    })

    return () => {
      simulation.stop()
    }
  }, [factions, relationships])

  return (
    <div className="bg-gray-800 rounded-lg p-4">
      <h3 className="text-gray-300 font-semibold mb-3">Faction Graph</h3>
      <div className="flex justify-center">
        <svg
          ref={svgRef}
          width={WIDTH}
          height={HEIGHT}
          className="rounded bg-gray-900"
        />
      </div>
      <div className="flex gap-4 mt-2 justify-center text-xs text-gray-400">
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-0.5 bg-green-500" /> Allied
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-0.5 bg-gray-500" /> Neutral
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-0.5 bg-red-500" /> Hostile
        </span>
      </div>
    </div>
  )
}
