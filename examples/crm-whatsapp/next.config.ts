import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // PGlite ships a WASM build of Postgres and must be loaded by Node.js
  // directly instead of being bundled.
  serverExternalPackages: ['@electric-sql/pglite'],
}

export default nextConfig
