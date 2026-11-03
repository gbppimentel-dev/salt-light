import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import path from "path";

export default defineConfig({
  server: {
    host: "127.0.0.1",
    port: 5174,
    strictPort: true,
  },

  plugins: [
    react(),

    VitePWA({
      registerType: "autoUpdate",

      includeAssets: ["brand-mark.png", "favicon.ico", "favicon.png", "apple-touch-icon.png"],

      manifest: {
        name: "Salt & Light",
        short_name: "Salt & Light",
        description: "Meaningful goals, a thoughtful journal, and a daily walk in faith.",
        theme_color: "#203f33",
        background_color: "#f7f6f1",
        display: "standalone",
        orientation: "portrait",
        scope: "/",
        start_url: "/",

        icons: [
          {
            src: "/pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "/pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },

      devOptions: { enabled: false },
      workbox: {
        runtimeCaching: [
          {
            urlPattern: /\/rpg\/.*\.png$/,
            handler: "CacheFirst",
            options: {
              cacheName: "salt-light-rpg-art-v1",
              expiration: { maxEntries: 240, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],

  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ["react", "react-dom", "react-router-dom"],
          motion: ["framer-motion"],
        },
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
