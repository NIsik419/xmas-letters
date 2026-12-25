import { defineConfig } from "vitest/config";
import { cloudflareTest } from "@cloudflare/vitest-plugin";

export default defineConfig({
  plugins: [cloudflareTest({ wrangler: { configPath: "./wrangler.jsonc" }, miniflare: { bindings: { ADMIN_TOKEN: "test-admin-token", ALLOWED_ORIGINS: "http://localhost:3000" } } })],
  test: { include: ["test/**/*.test.ts"] },
});
