import path from 'node:path'
import type { NextConfig } from 'next'

// Rewrites are resolved at BUILD time: set BACKEND_INTERNAL_URL before building if the API port changes.
const api = process.env.BACKEND_INTERNAL_URL ?? 'http://127.0.0.1:4000'

const config: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: path.join(__dirname, '..'),
  poweredByHeader: false,
  rewrites: async () => [{ source: '/api/:path*', destination: `${api}/api/:path*` }],
  headers: async () => [{ source: '/:path*', headers: [{ key: 'X-Frame-Options', value: 'DENY' }, { key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'same-origin' }] }],
}
export default config
