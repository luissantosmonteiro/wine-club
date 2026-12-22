import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  // Relative paths work at any address, so the repository can have any name.
  base: "./",
  plugins: [
    VitePWA({
      registerType: "prompt", // never reload under someone who is writing a note
      includeAssets: ["icons/icon-180.png"],
      manifest: {
        name: "Wine Club",
        short_name: "Wine Club",
        description: "Tastings, wines and grapes of a friends' wine club, and a place to learn from them.",
        lang: "en",
        start_url: "./",
        scope: "./",
        display: "standalone",
        background_color: "#3a0818",
        theme_color: "#3a0818",
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,json,woff2,png}"],
        // Photos are heavy: keep them once seen, instead of downloading all up front.
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes("/img/"),
            handler: "StaleWhileRevalidate",
            options: { cacheName: "wineclub-photos", expiration: { maxEntries: 80 } },
          },
        ],
      },
    }),
  ],
});
