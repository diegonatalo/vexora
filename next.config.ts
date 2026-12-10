import type { NextConfig } from "next";
import { REDIRECTS } from "@/lib/redirects";
import { securityHeaders } from "@/lib/security-headers";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  redirects: async () => REDIRECTS,
  // o @react-pdf/renderer carrega o motor de layout (yoga, WebAssembly) com `fetch` de uma URL
  // `data:` embutida no próprio pacote; nenhum outro domínio é chamado pelo navegador
  headers: async () => securityHeaders({ connect: ["data:"] }),
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
