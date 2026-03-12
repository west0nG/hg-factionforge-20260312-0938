import { EXAMPLE_WORLD } from '../../services/presets'

export default function ExampleWorldLoader({ onLoad, disabled }) {
  function handleClick() {
    onLoad(EXAMPLE_WORLD)
  }

  return (
    <button
      onClick={handleClick}
      disabled={disabled}
      className="px-4 py-2 bg-faction-highlight text-black font-semibold rounded hover:bg-yellow-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
    >
      Load Example World
    </button>
  )
}
