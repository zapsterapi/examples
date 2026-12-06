import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // This example ships its own AGENTS.md, so `next dev` must not rewrite it.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // PGlite ships a WASM build of Postgres and must be loaded by Node.js
  // directly instead of being bundled.
  serverExternalPackages: ['@electric-sql/pglite'],
}

export default nextConfig
