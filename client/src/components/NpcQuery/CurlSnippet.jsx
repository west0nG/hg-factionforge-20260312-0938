import { useState, useCallback } from 'react'

export default function CurlSnippet({ simId, query }) {
  const [copied, setCopied] = useState(false)

  const curlCommand = `curl -X POST http://localhost:8000/api/query \\
  -H "Content-Type: application/json" \\
  -d '{"sim_id": "${simId}", "query": "${query.replace(/'/g, "\\'")}"}'`

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(curlCommand).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }, [curlCommand])

  return (
    <div className="mt-4">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-gray-400 uppercase tracking-wide">cURL</span>
        <button
          onClick={handleCopy}
          className="text-xs px-2 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors"
        >
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      <pre className="bg-gray-900 text-green-400 font-mono text-sm p-3 rounded overflow-x-auto whitespace-pre-wrap break-all">
        {curlCommand}
      </pre>
    </div>
  )
}
