import { defineConfig } from "vitepress";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vitepress.dev/reference/site-config
export default defineConfig({
  title: "headless-upload",
  description:
    "A headless React hook and Vue 3 composable for file uploads with progress tracking, retries, cancellation, and chunked uploads for large files.",
  base: "/headless-upload/",
  // VitePress doesn't add `base` to URLs in `head`, so it's spelled out here.
  head: [
    [
      "link",
      { rel: "icon", type: "image/svg+xml", href: "/headless-upload/icon.svg" },
    ],
  ],
  vite: {
    plugins: [react(), tailwindcss()],
  },
  themeConfig: {
    sidebar: [
      {
        text: "Introduction",
        items: [
          { text: "Getting Started", link: "/get-started" },
          { text: "Recipes", link: "/recipes" },
          { text: "Vue", link: "/vue" },
          {
            text: "Migrating from use-courier",
            link: "/migrating-from-use-courier",
          },
        ],
      },
      {
        text: "API Reference",
        items: [
          { text: "Functions and Options", link: "/api" },
          { text: "Upload Lifecycle", link: "/upload-lifecycle" },
          { text: "Large File Uploads", link: "/large-files" },
          { text: "Backend Integration", link: "/backend-integration" },
        ],
      },
      {
        text: "Framework Examples",
        items: [
          { text: "Express", link: "/examples/express" },
          { text: "Next.js", link: "/examples/nextjs" },
          { text: "Nuxt", link: "/examples/nuxt" },
          { text: "TanStack Start", link: "/examples/tanstack-start" },
          { text: "Hono", link: "/examples/hono" },
        ],
      },
      {
        text: "Integrations",
        items: [
          {
            text: "Shadcn Attachments",
            link: "/integrations/shadcn-attachments",
          },
        ],
      },
      {
        text: "Other",
        items: [
          { text: "About", link: "/about" },
          { text: "License", link: "/license" },
        ],
      },
    ],

    socialLinks: [
      { icon: "github", link: "https://github.com/mrphilipp7/headless-upload" },
    ],
  },
});
