/** @type {import('next').NextConfig} */
module.exports = {
  outputFileTracingRoot: __dirname,
  // Migration must pass the compiler; do not inherit legacy type-error bypasses.
  eslint: { ignoreDuringBuilds: true },
  // All current next/image usages are these bundled brand assets. Do not let
  // the optimizer fetch or decode arbitrary remote or application resources.
  images: {
    remotePatterns: [],
    localPatterns: [
      { pathname: '/brand/rapidrounds-metallic.png', search: '' },
      { pathname: '/brand/rapidrounds-metallic-soft.webp', search: '' },
    ],
    dangerouslyAllowSVG: false,
  },
}
