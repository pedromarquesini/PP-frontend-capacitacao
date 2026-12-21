import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permite acessar o dev server pelo IP da rede local (ex.: WSL/outro
  // dispositivo), além de localhost. Só vale em desenvolvimento.
  allowedDevOrigins: ["172.30.64.1"],
  
  // `cacheComponents` fica desligado de propósito: neste template toda página
  // autenticada lê o cookie de sessão e é renderizada por requisição (modelo
  // dinâmico clássico do App Router). Ligue apenas depois de ler
  // node_modules/next/dist/docs/01-app/02-guides/authentication-with-cache-components.md
  experimental: {
    // Fotos de post têm até 5 MB (veja schemas/post.ts); o padrão das Server Actions é 1 MB.
    serverActions: { bodySizeLimit: "6mb" },
  },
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
