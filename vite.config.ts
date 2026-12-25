import { defineConfig } from 'vite'

// Cache Three's renderer and core independently of the game code.
export default defineConfig({
  // The same dist/ works at the site root and under a Pages project path.
  base: './',
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three-core', test: /three[\\/]build[\\/]three\.core\.js$/ },
            { name: 'three-renderer', test: /three[\\/]build[\\/]three\.module\.js$/ },
          ],
        },
      },
    },
  },
})
