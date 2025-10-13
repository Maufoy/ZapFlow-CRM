import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
    ],
  },
  env: {
    N8N_GET_QR_WEBHOOK_URL: process.env.N8N_GET_QR_WEBHOOK_URL,
    N8N_GET_STATUS_WEBHOOK_URL: process.env.N8N_GET_STATUS_WEBHOOK_URL,
    N8N_SEND_MESSAGE_WEBHOOK_URL: process.env.N8N_SEND_MESSAGE_WEBHOOK_URL,
  },
};

export default nextConfig;
