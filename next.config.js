/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/__/auth/:path*',
          destination: 'https://gutters-budget-pro.firebaseapp.com/__/auth/:path*',
        },
      ],
    };
  },
};

module.exports = nextConfig;
