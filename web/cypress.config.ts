import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:8001',
    video: true,
    viewportWidth: 1280,
    viewportHeight: 720,
    supportFile: false,
  },
});
