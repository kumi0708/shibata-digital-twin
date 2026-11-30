import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteStaticCopy } from "vite-plugin-static-copy";

export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? "/shibata-digital-twin/" : "/",
  plugins: [
    react(),
    viteStaticCopy({
      targets: ["Workers", "Assets", "Widgets", "ThirdParty"].map((name) => ({
        src: `node_modules/cesium/Build/Cesium/${name}`,
        dest: "cesium",
      })),
    }),
  ],
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 4000,
  },
});
