/**
 * @file Next.js configuration.
 *
 * Tailwind CSS 4 is compiled by its Turbopack loader, and Serwist builds the service worker. The security
 * headers that never change are sent from here so they reach every response, including static files.
 */

import { withSerwist } from "@serwist/turbopack";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  /**
   * Adds the headers every response carries.
   * @returns The header rules.
   */
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "DENY" },
        {
          key: "Permissions-Policy",
          value: "camera=(self), microphone=(), geolocation=(), payment=()",
        },
      ],
    },
  ],
};

export default withSerwist(nextConfig);
