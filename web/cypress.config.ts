import { defineConfig } from "cypress";

export default defineConfig({
  e2e: {
    baseUrl: "http://localhost:8001",
    viewportWidth: 1280,
    viewportHeight: 720,
    video: true,
    supportFile: false,
  },
});
