import { join } from 'node:path';
import type { NextConfig } from 'next';
import { securityHeaders } from './src/server/security-headers.ts';

const config: NextConfig = {
  outputFileTracingRoot: join(import.meta.dirname, '../..'),
  transpilePackages: ['@thp/i18n'],
  // Server-only libraries loaded as they are, not bundled (PDF.js does not bundle cleanly).
  serverExternalPackages: ['unpdf'],
  // ESLint runs once for the whole monorepo (`pnpm lint`).
  eslint: { ignoreDuringBuilds: true },
  poweredByHeader: false,
  // Titles and descriptions go in the page's <head> for every visitor, not streamed in after the
  // content, so screen readers and search engines always see them.
  htmlLimitedBots: /.*/,
  headers: () => Promise.resolve([{ source: '/:path*', headers: [...securityHeaders] }]),
  // Forms send files of up to 10 MB (assignment files, menus, a family's photo of a signed
  // form); Next.js would refuse anything over 1 MB. The use cases still check every file's size.
  //
  // Builds start one page-building worker per CPU the machine reports. Render's build machines
  // report many CPUs but allow 8 GB, so the workers are capped and webpack trades a little speed
  // for memory; the build then fits however many CPUs the machine shows.
  experimental: {
    serverActions: { bodySizeLimit: '11mb' },
    cpus: 2,
    webpackMemoryOptimizations: true,
  },
};

export default config;
