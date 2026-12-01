// 獨立設定，避免 vitest 載入 vite.config.ts 裡的 Cloudflare plugin
import { defineConfig } from "vitest/config";

export default defineConfig({ test: { include: ["test/**/*.test.ts"] } });
