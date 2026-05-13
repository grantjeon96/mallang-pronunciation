import { defineConfig } from 'vite'

export default defineConfig({
  base: '/mallang-pronunciation/',
  build: {
    rollupOptions: {
      input: {
        main: './index.html',
        v2: './index_v2.html'
      }
    }
  }
})
