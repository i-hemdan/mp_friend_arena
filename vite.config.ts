import { defineConfig } from 'vite'

// Keep large, reusable art and renderer modules out of the gameplay chunk.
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
            {
              name: 'arenas',
              test: /[\\/]src[\\/](arenas[\\/]|maps[\\/]|(?:cycles|physics|insertions)\.ts$)/,
            },
          ],
        },
      },
    },
  },
})
