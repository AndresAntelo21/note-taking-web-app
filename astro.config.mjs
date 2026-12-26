import { defineConfig } from "astro/config";
import vercel from "@astrojs/vercel";
import node from "@astrojs/node";
export default defineConfig({
  adapter: process.env.VERCEL === "1" ? vercel() : node({ mode: "standalone" }),
  output: "server",
  devToolbar: { enabled: false },
  vite: { server: { watch: { ignored: ["**/.notes/**"] } } },
});
