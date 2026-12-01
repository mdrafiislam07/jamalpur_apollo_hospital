/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  // output: 'standalone' soriye dilam: OpenNext nijei output banay.
  // Docker e lagle: DOCKER_BUILD=1 diye build koro.
  ...(process.env.DOCKER_BUILD ? { output: 'standalone' } : {}),
  async headers() {
    return [{
      source: '/(.*)',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }
      ]
    }];
  }
};

// Local `npm run dev` e Cloudflare binding access er jonno (optional, kintu safe)
if (process.env.NODE_ENV === 'development') {
  import('@opennextjs/cloudflare').then((m) => m.initOpenNextCloudflareForDev()).catch(() => {});
}