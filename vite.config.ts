import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    // MapLibre v6 поставляется единым ESM-модулем (~300 КБ gzip).
    // Он загружается отдельно от React и первого экрана.
    chunkSizeWarningLimit: 1150,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'maplibre', test: /maplibre-gl[\\/]dist[\\/]maplibre-gl\.mjs$/, includeDependenciesRecursively: false },
            { name: 'ufa-geometry', test: /ufa\.geojson/ },
            { name: 'three-core', test: /three[\\/]build[\\/]three\.core\.js/ },
            { name: 'three-webgl', test: /three[\\/]build[\\/]three\.module\.js/, includeDependenciesRecursively: false },
          ],
        },
      },
    },
  },
})
