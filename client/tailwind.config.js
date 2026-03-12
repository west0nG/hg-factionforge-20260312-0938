/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        'faction-allied': '#22c55e',
        'faction-neutral': '#6b7280',
        'faction-hostile': '#ef4444',
        'faction-highlight': '#eab308',
        'gray-750': '#2a3040',
      }
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
  ],
}

